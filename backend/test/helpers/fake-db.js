// Minimal in-memory stand-in for MongoDB, so tests run with no database.
// Documents are still real Mongoose documents, so schemas and validation apply.
const mongoose = require("mongoose");

const collections = new Map();
const rows = (Model) => {
    if (!collections.has(Model.modelName)) collections.set(Model.modelName, []);
    return collections.get(Model.modelName);
};

const same = (a, b) => (a == null || b == null ? a == b : String(a) === String(b));

const matches = (row, filter = {}) =>
    Object.entries(filter).every(([key, expected]) => {
        if (key === "$or") return expected.some((option) => matches(row, option));
        if (expected && expected.constructor === Object) {
            if ("$ne" in expected) return !same(row[key], expected.$ne);
            throw new Error(`fake-db: unsupported filter ${JSON.stringify(expected)}`);
        }
        return same(row[key], expected);
    });

const project = (row, select) => {
    if (!select) return {...row};
    const fields = select.split(/\s+/).filter(Boolean);
    if (fields[0].startsWith("-")) {
        const hidden = fields.map((field) => field.slice(1));
        return Object.fromEntries(Object.entries(row).filter(([key]) => !hidden.includes(key)));
    }
    return Object.fromEntries(Object.entries(row).filter(([key]) => key === "_id" || fields.includes(key)));
};

const checkId = (id) => {
    if (!mongoose.isValidObjectId(id)) throw new mongoose.Error.CastError("ObjectId", id, "_id");
};

class Query {
    constructor(Model, run) {
        Object.assign(this, {Model, run, populates: [], fields: null, order: null});
    }
    select(fields) { this.fields = fields; return this; }
    populate(path, fields) { this.populates.push([path, fields]); return this; }
    sort(order) { this.order = order; return this; }

    hydrate(row) {
        const doc = this.Model.hydrate(project(row, this.fields));
        for (const [path, fields] of this.populates) {
            const {ref, refPath} = this.Model.schema.path(path).options;
            const Ref = mongoose.model(ref || row[refPath]);
            const target = rows(Ref).find((item) => same(item._id, row[path]));
            doc[path] = target ? Ref.hydrate(project(target, fields)) : null;
        }
        return doc;
    }

    async exec() {
        const result = await this.run();
        if (!Array.isArray(result)) return result ? this.hydrate(result) : null;
        const sorted = [...result];
        for (const [key, direction] of Object.entries(this.order || {}).reverse()) {
            sorted.sort((a, b) => (a[key] > b[key] ? 1 : a[key] < b[key] ? -1 : 0) * direction);
        }
        return sorted.map((row) => this.hydrate(row));
    }
    then(resolve, reject) { return this.exec().then(resolve, reject); }
}

const plain = (doc) => doc.toObject({depopulate: true, virtuals: false, transform: false});

function install(Model) {
    const query = (run) => new Query(Model, run);
    const remove = (test) => {
        const index = rows(Model).findIndex(test);
        return index < 0 ? null : rows(Model).splice(index, 1)[0];
    };
    const byId = (id) => (row) => same(row._id, id);

    Object.assign(Model, {
        find: (filter) => query(async () => rows(Model).filter((row) => matches(row, filter))),
        findOne: (filter) => query(async () => rows(Model).find((row) => matches(row, filter))),
        findById: (id) => query(async () => { checkId(id); return rows(Model).find(byId(id)); }),
        findByIdAndDelete: (id) => query(async () => { checkId(id); return remove(byId(id)); }),
        findOneAndDelete: (filter) => query(async () => remove((row) => matches(row, filter))),
        findByIdAndUpdate: (id, update) => query(async () => {
            checkId(id);
            const row = rows(Model).find(byId(id));
            if (!row) return null;
            const doc = Model.hydrate({...row});
            doc.set(update);
            await doc.save();
            return rows(Model).find(byId(id));
        }),
        exists: async (filter) => rows(Model).find((row) => matches(row, filter)) || null,
        countDocuments: async (filter) => rows(Model).filter((row) => matches(row, filter)).length,
        distinct: async (key, filter) =>
            [...new Set(rows(Model).filter((row) => matches(row, filter)).map((row) => row[key]))],
        // Supports the one pipeline the app uses: count rows per value of a field.
        aggregate: async ([{$group}]) => {
            const key = $group._id.slice(1);
            const counts = new Map();
            for (const row of rows(Model)) counts.set(String(row[key]), (counts.get(String(row[key])) || 0) + 1);
            return [...counts].map(([_id, count]) => ({_id, count}));
        },
        create: async (data) => new Model(data).save()
    });

    Model.prototype.save = async function () {
        await this.validate();
        const index = rows(Model).findIndex(byId(this._id));
        const now = new Date();
        const row = {createdAt: now, ...plain(this), updatedAt: now};
        if (index < 0) rows(Model).push(row);
        else rows(Model)[index] = {...rows(Model)[index], ...row};
        this.$isNew = false;
        return this;
    };
    Model.prototype.deleteOne = async function () { remove(byId(this._id)); };
}

module.exports = {install, rows, reset: () => collections.clear()};
