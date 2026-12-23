// Imitación de @capacitor-community/sqlite sobre el SQLite de Node, con las mismas reglas que el plugin de Android:
// una sentencia por elemento, transacción única en executeSet y errores como rechazo.
const { DatabaseSync } = require('node:sqlite');

function pluginFalso(archivo = ':memory:') {
  let db = null, conexion = false;
  const p = {
    fallar: null,          // (metodo, parametros) => Error | undefined
    escrituras: [],        // cuántas sentencias llevó cada executeSet
    get db() { return db; },
    async createConnection() {
      if (conexion) throw new Error('CreateConnection: Connection caserito already exists');
      conexion = true;
    },
    async open() { if (!conexion) throw new Error('Open: No connection'); if (!db) db = new DatabaseSync(archivo); },
    async execute({ statements }) { db.exec(statements); return { changes: { changes: 0 } }; },
    async query({ statement, values }) { return { values: db.prepare(statement).all(...values).map(f => ({ ...f })) }; },
    async executeSet({ set }) {
      if (!set.length) throw new Error('ExecuteSet: Must provide a non-empty set of SQL statements');
      const enviado = JSON.parse(JSON.stringify(set));      // cruza el puente como JSON
      p.escrituras.push(enviado.length);
      db.exec('BEGIN');
      try {
        for (const { statement, values } of enviado) {
          if (values.length > 999) throw new Error('too many SQL variables');
          if (Array.isArray(values[0])) throw new Error('formato no usado');
          db.prepare(statement).run(...values);
        }
        const e = p.fallar && p.fallar(enviado);
        if (e) throw e;
        db.exec('COMMIT');
      } catch (e) { db.exec('ROLLBACK'); throw new Error('ExecuteSet: ' + e.message); }
      return { changes: { changes: 1 } };
    },
  };
  return p;
}
module.exports = { pluginFalso };
