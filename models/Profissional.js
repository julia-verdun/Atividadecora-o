const mongoose = require("mongoose");
const { timeStamp, time } = require("node:console");
const { type } = require("node:os");

const ProfissionalSchema = new mongoose.Schema({
    nome: { type: String, require: true },
    cargo: {
        type: String,
        enum: ["medico", "enfermeiro", "tecnico", "residente", "outro"],
        require: true
    },
    registro: { Type: String },
    ativo: { type: Boolean, default: true }
}, { timeStamp: true }

)

module.exports = mongoose.model("Profissional", profissionalSchema);