
const app = require('./index');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 Server avviato sulla porta ${PORT}`);
  console.log(`📚 Documentazione API interattiva disponibile su: http://localhost:${PORT}/api-docs`);
  console.log(`📋 OpenAPI JSON spec: http://localhost:${PORT}/api-docs.json`);
});
    