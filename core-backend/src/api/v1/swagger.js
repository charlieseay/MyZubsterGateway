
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
            amount: { type: 'number', description: 'Importo in XMR' },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        Skill: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'ID skill' },
            name: { type: 'string', description: 'Nome skill' },
            description: { type: 'string', description: 'Descrizione skill' },
            price: { type: 'number', description: 'Prezzo in XMR' },
            category: { type: 'string', description: 'Categoria' }
          }
        },
        Payment: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'ID pagamento' },
            orderId: { type: 'string', description: 'ID ordine' },
            amount: { type: 'number', description: 'Importo' },
            currency: { type: 'string', enum: ['XMR', 'TARI'] },
            status: { type: 'string', enum: ['pending', 'completed', 'failed'] },
            txHash: { type: 'string', description: 'Hash transazione' }
          }
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string', description: 'Messaggio di errore' },
            code: { type: 'integer', description: 'Codice errore' }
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
      { name: 'Payments', description: 'Gestione pagamenti' },
      { name: 'Reviews', description: 'Gestione recensioni' },
      { name: 'Escrow', description: 'Gestione escrow' }
    ],
    paths: {
      '/api/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Registra un nuovo utente',
          security: [],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['username', 'email', 'password'],
                  properties: {
                    username: { type: 'string', example: 'utente123' },
                    email: { type: 'string', format: 'email', example: 'utente@example.com' },
                    password: { type: 'string', format: 'password', example: 'password123' }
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
      '/api/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Accedi con credenziali',
          security: [],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['email', 'password'],
                  properties: {
                    email: { type: 'string', format: 'email', example: 'utente@example.com' },
                    password: { type: 'string', format: 'password', example: 'password123' }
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
                      token: { type: 'string' },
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
      '/api/users': {
        get: {
          tags: ['Users'],
          summary: 'Ottieni lista utenti',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } }
          ],
          responses: {
            200: {
              description: 'Lista utenti',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      users: { type: 'array', items: { '$ref': '#/components/schemas/User' } },
                      total: { type: 'integer' }
                    }
                  }
                }
              }
            }
          }
        }
      },
      '/api/users/{id}': {
        get: {
          tags: ['Users'],
          summary: 'Ottieni utente per ID',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } }
          ],
          responses: {
            200: {
              description: 'Dettagli utente',
              content: { 'application/json': { schema: { '$ref': '#/components/schemas/User' } } }
            },
            404: {
              description: 'Utente non trovato',
              content: { 'application/json': { schema: { '$ref': '#/components/schemas/Error' } } }
            }
          }
        }
      },
      '/api/bookings': {
        get: {
          tags: ['Bookings'],
          summary: 'Ottieni le prenotazioni',
          security: [{ bearerAuth: [] }],
          responses: {
            200: {
              description: 'Lista prenotazioni',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: { '$ref': '#/components/schemas/Booking' }
                  }
                }
              }
            }
          }
        },
        post: {
          tags: ['Bookings'],
          summary: 'Crea una nuova prenotazione',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['skillId', 'amount'],
                  properties: {
                    skillId: { type: 'string', example: '64abc123def456' },
                    amount: { type: 'number', example: 0.05 },
                    notes: { type: 'string', example: 'Note aggiuntive' }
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
      '/api/bookings/{id}': {
        get: {
          tags: ['Bookings'],
          summary: 'Ottieni prenotazione per ID',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } }
          ],
          responses: {
            200: {
              description: 'Dettagli prenotazione',
              content: { 'application/json': { schema: { '$ref': '#/components/schemas/Booking' } } }
            },
            404: {
              description: 'Prenotazione non trovata',
              content: { 'application/json': { schema: { '$ref': '#/components/schemas/Error' } } }
            }
          }
        },
        put: {
          tags: ['Bookings'],
          summary: 'Aggiorna prenotazione',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } }
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', enum: ['confirmed', 'completed', 'cancelled'] }
                  }
                }
              }
            }
          },
          responses: {
            200: {
              description: 'Prenotazione aggiornata',
              content: { 'application/json': { schema: { '$ref': '#/components/schemas/Booking' } } }
            }
          }
        }
      },
      '/api/skills': {
        get: {
          tags: ['Skills'],
          summary: 'Ottieni lista competenze',
          security: [],
          parameters: [
            { name: 'category', in: 'query', schema: { type: 'string' } },
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } }
          ],
          responses: {
            200: {
              description: 'Lista competenze',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: { '$ref': '#/components/schemas/Skill' }
                  }
                }
              }
            }
          }
        },
        post: {
          tags: ['Skills'],
          summary: 'Crea una nuova competenza',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name', 'description', 'price'],
                  properties: {
                    name: { type: 'string', example: 'Sviluppo Web' },
                    description: { type: 'string', example: 'Sviluppo applicazioni web' },
                    price: { type: 'number', example: 0.1 },
                    category: { type: 'string', example: 'Tecnologia' }
                  }
                }
              }
            }
          },
          responses: {
            201: {
              description: 'Competenza creata',
              content: { 'application/json': { schema: { '$ref': '#/components/schemas/Skill' } } }
            }
          }
        }
      },
      '/api/payments': {
        get: {
          tags: ['Payments'],
          summary: 'Ottieni pagamenti',
          security: [{ bearerAuth: [] }],
          responses: {
            200: {
              description: 'Lista pagamenti',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: { '$ref': '#/components/schemas/Payment' }
                  }
                }
              }
            }
          }
        }
      },
      '/api/payments/monero/address': {
        post: {
          tags: ['Payments'],
          summary: 'Genera indirizzo Monero per pagamento',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['orderId', 'amount'],
                  properties: {
                    orderId: { type: 'string', example: '64abc123' },
                    amount: { type: 'number', example: 0.05 }
                  }
                }
              }
            }
          },
          responses: {
            200: {
              description: 'Indirizzo Monero generato',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      address: { type: 'string', description: 'Indirizzo Monero' },
                      amount: { type: 'number', description: 'Importo richiesto in XMR' },
                      expiresAt: { type: 'string', format: 'date-time' }
                    }
                  }
                }
              }
            }
          }
        }
      },
      '/api/reviews': {
        get: {
          tags: ['Reviews'],
          summary: 'Ottieni recensioni',
          security: [],
          parameters: [
            { name: 'userId', in: 'query', schema: { type: 'string' } },
            { name: 'skillId', in: 'query', schema: { type: 'string' } }
          ],
          responses: {
            200: {
              description: 'Lista recensioni',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        rating: { type: 'integer', minimum: 1, maximum: 5 },
                        comment: { type: 'string' },
                        author: { '$ref': '#/components/schemas/User' }
                      }
                    }
                  }
                }
              }
            }
          }
        },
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
                  required: ['bookingId', 'rating'],
                  properties: {
                    bookingId: { type: 'string', example: '64abc123' },
                    rating: { type: 'integer', minimum: 1, maximum: 5, example: 5 },
                    comment: { type: 'string', example: 'Ottimo servizio!' }
                  }
                }
              }
            }
          },
          responses: {
            201: { description: 'Recensione creata' },
            400: { description: 'Dati non validi', content: { 'application/json': { schema: { '$ref': '#/components/schemas/Error' } } } }
          }
        }
      },
      '/api/escrow': {
        post: {
          tags: ['Escrow'],
          summary: 'Crea un escrow',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['bookingId', 'amount'],
                  properties: {
                    bookingId: { type: 'string', example: '64abc123' },
                    amount: { type: 'number', example: 0.05 }
                  }
                }
              }
            }
          },
          responses: {
            201: {
              description: 'Escrow creato',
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
      },
      '/api/escrow/{id}/release': {
        post: {
          tags: ['Escrow'],
          summary: 'Rilascia fondi escrow',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } }
          ],
          responses: {
            200: { description: 'Fondi rilasciati con successo' },
            403: { description: 'Non autorizzato', content: { 'application/json': { schema: { '$ref': '#/components/schemas/Error' } } } },
            404: { description: 'Escrow non trovato', content: { 'application/json': { schema: { '$ref': '#/components/schemas/Error' } } } }
          }
        }
      }
    }
  },
  apis: []
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
