const mongoose = require("mongoose");

const cicloRCPSchema = new mongoose.Schema({
    numero: { type: Number, required: true },
    inicio: { type: Date, default: Date.now },
    fim: { type: Date },
    duracaosegundos: { type: Number },
    responsavel: { type: String }
})

const adminisracaomedicamentoSchema = new mongoose.Schema({
    nome: { type: String, riquired: true },
    DoseMg: { type: Number, riquired: true },
    DoseMl: { type: Number },
    concentracaoMGML: { type: Number },
    usuario: { type: String, riquired: true },
    horaAdministracao: { type: Date, default: Date.now }
})

const desfribiladorSchema = new mongoose.Schema({
    joules: { type: Number, required : true  },
    tipo: { type: String, enum: ["manofasico", "bifasico"], default: "bifasico" },
    usuario: { type: String, required: true },
    horario: { type: Date, default: Date.now }
})

const paradaCardiacaSchema = new mongoose.Schema({


   //identificando nosso paciente  
    paciente: {
    nome: { type: String, required: true },
    idade: { type: Number },
    leito: { type: String }
  },
 


  // Controle de tempo da parada
  horaInicio: { type: Date, default: Date.now },    
  horaFim: { type: Date },                          
  duracaoTotalMin: { type: Number },               

  
 
  // Status atual da parada
  status: {
    type: String,
    enum: ["ativa", "encerrada", "roas"],           
    default: "ativa"
  },
 
  // Arrays de eventos (cada push adiciona um item)
  ciclosRCP: [cicloRCPSchema],
  medicacoes: [adminisracaomedicamentoSchema],
  desfibrilacoes: [desfribiladorSchema],
 
  // Equipe de atendimento
  equipe: [{ type: mongoose.Schema.Types.ObjectId, ref: "Profissional" }],
 
  // Ritmo inicial identificado
  ritmoInicial: {
    type: String,
    enum: ["FV", "TV", "AESP", "assistolia", "desconhecido"],
    default: "desconhecido"
  },
 
  // Resultado
  desfecho: {
    type: String,
    enum: ["ROAS", "obito", "em_andamento"],
    default: "em_andamento"
  }
 
}, { 
  timestamps: true   // cria automaticamente createdAt e updatedAt
});