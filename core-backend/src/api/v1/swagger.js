
const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API Documentazione Interattiva',
      version: '1.0.0',
      description: 'Documentazione API interattiva per la piattaforma. Esplora e testa tutti gli endpoint disponibili.',
      contact: {
        name: 'Support',
        email: 'support@example.com'
      },
      license: {
        name: 'GPL-3.0',
        url: 'https://www.gnu.org/licenses/gpl-3.0.html'
      }
    },
    servers: [
      {
        url: '/api/v1',
        description: 'API v1'
      },
      {
        url: '/api',
        description: 'API principale'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Inserisci il token JWT nel formato: Bearer <token>'
        }
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'ID univoco utente' },
            username: { type: 'string', description: 'Nome utente' },
            email: { type: 'string', format: 'email', description: 'Email utente' },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        Booking: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            userId: { type: 'string' },
            skillId: { type: 'string' },
            status: { type: 'string', enum: ['pending', 'confirmed', 'completed', 'cancelled'] },
            amount: { type: 'number' },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        Skill: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            description: { type: 'string' },
            price: { type: 'number' },
            category: { type: 'string' }
          }
        },
        Review: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            userId: { type: 'string' },
            targetId: { type: 'string' },
            rating: { type: 'integer', minimum: 1, maximum: 5 },
            comment: { type: 'string' }
          }
        },
        Payment: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            amount: { type: 'number' },
            currency: { type: 'string', default: 'XMR' },
            status: { type: 'string', enum: ['pending', 'completed', 'failed'] },
            txHash: { type: 'string' }
          }
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string', description: 'Messaggio di errore' },
            code: { type: 'integer', description: 'Codice errore HTTP' }
          }
        },
        AuthRequest: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 8 }
          }
        },
        AuthResponse: {
          type: 'object',
          properties: {
            token: { type: 'string', description: 'JWT token di accesso' },
            user: { $ref: '#/components/schemas/User' }
          }
        }
      }
    },
    tags: [
      { name: 'Auth', description: 'Autenticazione e autorizzazione' },
      { name: 'Users', description: 'Gestione utenti' },
      { name: 'Bookings', description: 'Prenotazioni servizi' },
      { name: 'Skills', description: 'Competenze e servizi' },
      { name: 'Reviews', description: 'Recensioni e valutazioni' },
      { name: 'Payments', description: 'Pagamenti e transazioni' },
      { name: 'Escrow', description: 'Servizio escrow' },
      { name: 'Notifications', description: 'Notifiche utente' }
    ],
    paths: {
      '/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Registra un nuovo utente',
          description: 'Crea un nuovo account utente nella piattaforma',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  allOf: [
                    { $ref: '#/components/schemas/AuthRequest' },
                    {
                      type: 'object',
                      properties: {
                        username: { type: 'string', minLength: 3 }
                      },
                      required: ['username']
                    }
                  ]
                },
                example: {
                  username: 'mario_rossi',
                  email: 'mario@example.com',
                  password: 'password123'
                }
              }
            }
          },
          responses: {
            201: {
              description: 'Utente creato con successo',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/AuthResponse' }
                }
              }
            },
            400: {
              description: 'Dati non validi',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Error' }
                }
              }
            },
            409: {
              description: 'Email o username già in uso',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Error' }
                }
              }
            }
          }
        }
      },
      '/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Accedi alla piattaforma',
          description: 'Effettua il login con email e password',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/AuthRequest' },
                example: {
                  email: 'mario@example.com',
                  password: 'password123'
                }
              }
            }
          },
          responses: {
            200: {
              description: 'Login effettuato con successo',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/AuthResponse' }
                }
              }
            },
            401: {
              description: 'Credenziali non valide',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Error' }
                }
              }
            }
          }
        }
      },
      '/users/me': {
        get: {
          tags: ['Users'],
          summary: 'Ottieni profilo utente corrente',
          security: [{ bearerAuth: [] }],
          responses: {
            200: {
              description: 'Profilo utente',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/User' }
                }
              }
            },
            401: {
              description: 'Non autenticato',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Error' }
                }
              }
            }
          }
        }
      },
      '/bookings': {
        get: {
          tags: ['Bookings'],
          summary: 'Lista prenotazioni',
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: 'status',
              in: 'query',
              schema: { type: 'string', enum: ['pending', 'confirmed', 'completed', 'cancelled'] },
              description: 'Filtra per stato'
            },
            {
              name: 'page',
              in: 'query',
              schema: { type: 'integer', default: 1 },
              description: 'Numero pagina'
            },
            {
              name: 'limit',
              in: 'query',
              schema: { type: 'integer', default: 20 },
              description: 'Elementi per pagina'
            }
          ],
          responses: {
            200: {
              description: 'Lista prenotazioni',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      bookings: {
                        type: 'array',
                        items: { $ref: '#/components/schemas/Booking' }
                      },
                      total: { type: 'integer' },
                      page: { type: 'integer' }
                    }
                  }
                }
              }
            }
          }
        },
        post: {
          tags: ['Bookings'],
          summary: 'Crea nuova prenotazione',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['skillId', 'date'],
                  properties: {
                    skillId: { type: 'string' },
                    date: { type: 'string', format: 'date-time' },
                    notes: { type: 'string' }
                  }
                }
              }
            }
          },
          responses: {
            201: {
              description: 'Prenotazione creata',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Booking' }
                }
              }
            }
          }
        }
      },
      '/skills': {
        get: {
          tags: ['Skills'],
          summary: 'Lista competenze disponibili',
          parameters: [
            {
              name: 'category',
              in: 'query',
              schema: { type: 'string' },
              description: 'Filtra per categoria'
            },
            {
              name: 'search',
              in: 'query',
              schema: { type: 'string' },
              description: 'Ricerca testuale'
            }
          ],
          responses: {
            200: {
              description: 'Lista competenze',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/Skill' }
                  }
                }
              }
            }
          }
        }
      },
      '/payments/create': {
        post: {
          tags: ['Payments'],
          summary: 'Crea richiesta di pagamento',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['bookingId', 'amount'],
                  properties: {
                    bookingId: { type: 'string' },
                    amount: { type: 'number' },
                    currency: { type: 'string', default: 'XMR' }
                  }
                }
              }
            }
          },
          responses: {
            200: {
              description: 'Richiesta pagamento creata',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      address: { type: 'string', description: 'Indirizzo wallet per il pagamento' },
                      amount: { type: 'number' },
                      paymentId: { type: 'string' }
                    }
                  }
                }
              }
            }
          }
        }
      },
      '/reviews': {
        post: {
          tags: ['Reviews'],
          summary: 'Crea una recensione',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['targetId', 'rating'],
                  properties: {
                    targetId: { type: 'string' },
                    rating: { type: 'integer', minimum: 1, maximum: 5 },
                    comment: { type: 'string', maxLength: 1000 }
                  }
                }
              }
            }
          },
          responses: {
            201: {
              description: 'Recensione creata',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Review' }
                }
              }
            }
          }
        }
      },
      '/escrow/create': {
        post: {
          tags: ['Escrow'],
          summary: 'Crea contratto escrow',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['bookingId', 'amount'],
                  properties: {
                    bookingId: { type: 'string' },
                    amount: { type: 'number' },
                    arbiter: { type: 'string', description: 'Indirizzo arbitro (opzionale)' }
                  }
                }
              }
            }
          },
          responses: {
            200: {
              description: 'Escrow creato con successo',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      escrowId: { type: 'string' },
                      status: { type: 'string' },
                      amount: { type: 'number' }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  },
  apis: [
    './routes/*.js',
    './core-backend/routes/*.js',
    './core-backend/src/routes/*.js',
    './core-backend/src/api/v1/*.js'
  ]
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
