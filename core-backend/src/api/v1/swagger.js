
const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API Documentazione Interattiva',
      version: '1.0.0',
      description: 'Documentazione API interattiva per il backend del marketplace',
      contact: {
        name: 'Support',
        email: 'support@example.com'
      }
    },
    servers: [
      {
        url: '/api/v1',
        description: 'API v1'
      },
      {
        url: '/',
        description: 'Root API'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'ID utente' },
            username: { type: 'string', description: 'Nome utente' },
            email: { type: 'string', format: 'email', description: 'Email utente' },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        Booking: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'ID prenotazione' },
            userId: { type: 'string', description: 'ID utente' },
            skillId: { type: 'string', description: 'ID skill' },
            status: { type: 'string', enum: ['pending', 'confirmed', 'completed', 'cancelled'] },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        Skill: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'ID skill' },
            name: { type: 'string', description: 'Nome skill' },
            description: { type: 'string', description: 'Descrizione skill' },
            price: { type: 'number', description: 'Prezzo in XMR' }
          }
        },
        Review: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'ID recensione' },
            userId: { type: 'string', description: 'ID utente recensore' },
            rating: { type: 'integer', minimum: 1, maximum: 5 },
            comment: { type: 'string', description: 'Commento' }
          }
        },
        Payment: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'ID pagamento' },
            amount: { type: 'number', description: 'Importo in XMR' },
            address: { type: 'string', description: 'Indirizzo Monero' },
            status: { type: 'string', enum: ['pending', 'completed', 'failed'] },
            txHash: { type: 'string', description: 'Hash transazione' }
          }
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string', description: 'Messaggio di errore' },
            message: { type: 'string', description: 'Dettagli errore' }
          }
        }
      }
    },
    security: [{ bearerAuth: [] }],
    tags: [
      { name: 'Auth', description: 'Autenticazione e autorizzazione' },
      { name: 'Users', description: 'Gestione utenti' },
      { name: 'Bookings', description: 'Gestione prenotazioni' },
      { name: 'Skills', description: 'Gestione competenze' },
      { name: 'Reviews', description: 'Gestione recensioni' },
      { name: 'Payments', description: 'Gestione pagamenti' },
      { name: 'Notifications', description: 'Gestione notifiche' }
    ],
    paths: {
      '/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Registrazione nuovo utente',
          security: [],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['username', 'email', 'password'],
                  properties: {
                    username: { type: 'string', example: 'mario_rossi' },
                    email: { type: 'string', format: 'email', example: 'mario@example.com' },
                    password: { type: 'string', minLength: 8, example: 'Password123!' }
                  }
                }
              }
            }
          },
          responses: {
            201: {
              description: 'Utente registrato con successo',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      token: { type: 'string', description: 'JWT token' },
                      user: { '$ref': '#/components/schemas/User' }
                    }
                  }
                }
              }
            },
            400: {
              description: 'Dati non validi',
              content: { 'application/json': { schema: { '$ref': '#/components/schemas/Error' } } }
            }
          }
        }
      },
      '/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Login utente',
          security: [],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['email', 'password'],
                  properties: {
                    email: { type: 'string', format: 'email', example: 'mario@example.com' },
                    password: { type: 'string', example: 'Password123!' }
                  }
                }
              }
            }
          },
          responses: {
            200: {
              description: 'Login effettuato con successo',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      token: { type: 'string', description: 'JWT token' },
                      user: { '$ref': '#/components/schemas/User' }
                    }
                  }
                }
              }
            },
            401: {
              description: 'Credenziali non valide',
              content: { 'application/json': { schema: { '$ref': '#/components/schemas/Error' } } }
            }
          }
        }
      },
      '/users': {
        get: {
          tags: ['Users'],
          summary: 'Lista utenti',
          responses: {
            200: {
              description: 'Lista utenti',
              content: {
                'application/json': {
                  schema: { type: 'array', items: { '$ref': '#/components/schemas/User' } }
                }
              }
            }
          }
        }
      },
      '/users/{id}': {
        get: {
          tags: ['Users'],
          summary: 'Ottieni utente per ID',
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' }, description: 'ID utente' }
          ],
          responses: {
            200: {
              description: 'Dati utente',
              content: { 'application/json': { schema: { '$ref': '#/components/schemas/User' } } }
            },
            404: {
              description: 'Utente non trovato',
              content: { 'application/json': { schema: { '$ref': '#/components/schemas/Error' } } }
            }
          }
        }
      },
      '/bookings': {
        get: {
          tags: ['Bookings'],
          summary: 'Lista prenotazioni utente',
          responses: {
            200: {
              description: 'Lista prenotazioni',
              content: {
                'application/json': {
                  schema: { type: 'array', items: { '$ref': '#/components/schemas/Booking' } }
                }
              }
            }
          }
        },
        post: {
          tags: ['Bookings'],
          summary: 'Crea nuova prenotazione',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['skillId'],
                  properties: {
                    skillId: { type: 'string', description: 'ID skill da prenotare' },
                    notes: { type: 'string', description: 'Note aggiuntive' }
                  }
                }
              }
            }
          },
          responses: {
            201: {
              description: 'Prenotazione creata',
              content: { 'application/json': { schema: { '$ref': '#/components/schemas/Booking' } } }
            },
            400: {
              description: 'Dati non validi',
              content: { 'application/json': { schema: { '$ref': '#/components/schemas/Error' } } }
            }
          }
        }
      },
      '/skills': {
        get: {
          tags: ['Skills'],
          summary: 'Lista competenze disponibili',
          security: [],
          parameters: [
            { name: 'category', in: 'query', schema: { type: 'string' }, description: 'Filtra per categoria' },
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 }, description: 'Numero pagina' },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 }, description: 'Risultati per pagina' }
          ],
          responses: {
            200: {
              description: 'Lista competenze',
              content: {
                'application/json': {
                  schema: { type: 'array', items: { '$ref': '#/components/schemas/Skill' } }
                }
              }
            }
          }
        }
      },
      '/reviews': {
        get: {
          tags: ['Reviews'],
          summary: 'Lista recensioni',
          security: [],
          responses: {
            200: {
              description: 'Lista recensioni',
              content: {
                'application/json': {
                  schema: { type: 'array', items: { '$ref': '#/components/schemas/Review' } }
                }
              }
            }
          }
        },
        post: {
          tags: ['Reviews'],
          summary: 'Crea nuova recensione',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['rating', 'bookingId'],
                  properties: {
                    bookingId: { type: 'string', description: 'ID prenotazione' },
                    rating: { type: 'integer', minimum: 1, maximum: 5 },
                    comment: { type: 'string', description: 'Commento recensione' }
                  }
                }
              }
            }
          },
          responses: {
            201: {
              description: 'Recensione creata',
              content: { 'application/json': { schema: { '$ref': '#/components/schemas/Review' } } }
            }
          }
        }
      },
      '/payments/create': {
        post: {
          tags: ['Payments'],
          summary: 'Crea richiesta di pagamento Monero',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['bookingId', 'amount'],
                  properties: {
                    bookingId: { type: 'string', description: 'ID prenotazione' },
                    amount: { type: 'number', description: 'Importo in XMR' }
                  }
                }
              }
            }
          },
          responses: {
            201: {
              description: 'Pagamento creato',
              content: { 'application/json': { schema: { '$ref': '#/components/schemas/Payment' } } }
            }
          }
        }
      },
      '/payments/status/{id}': {
        get: {
          tags: ['Payments'],
          summary: 'Verifica stato pagamento',
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' }, description: 'ID pagamento' }
          ],
          responses: {
            200: {
              description: 'Stato pagamento',
              content: { 'application/json': { schema: { '$ref': '#/components/schemas/Payment' } } }
            },
            404: {
              description: 'Pagamento non trovato',
              content: { 'application/json': { schema: { '$ref': '#/components/schemas/Error' } } }
            }
          }
        }
      }
    }
  },
  apis: []
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
