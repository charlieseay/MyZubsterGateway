
const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API Documentazione Interattiva',
      version: '1.0.0',
      description: 'Documentazione API interattiva per il backend della piattaforma',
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
            amount: { type: 'number', description: 'Importo' },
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
        Payment: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            orderId: { type: 'string' },
            amount: { type: 'number' },
            currency: { type: 'string' },
            status: { type: 'string', enum: ['pending', 'completed', 'failed'] },
            txHash: { type: 'string' }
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
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string', description: 'Messaggio di errore' },
            code: { type: 'integer', description: 'Codice errore' }
          }
        },
        AuthResponse: {
          type: 'object',
          properties: {
            token: { type: 'string', description: 'JWT token' },
            user: { $ref: '#/components/schemas/User' }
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
      { name: 'Reviews', description: 'Recensioni e valutazioni' },
      { name: 'Notifications', description: 'Notifiche' },
      { name: 'Admin', description: 'Pannello amministrazione' },
      { name: 'Escrow', description: 'Servizio escrow' },
      { name: 'Fees', description: 'Gestione commissioni' }
    ],
    paths: {
      '/api/v1/auth/register': {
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
                    password: { type: 'string', minLength: 6, example: 'password123' }
                  }
                }
              }
            }
          },
          responses: {
            201: {
              description: 'Utente registrato con successo',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } } }
            },
            400: { description: 'Dati non validi', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            409: { description: 'Email già in uso', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
          }
        }
      },
      '/api/v1/auth/login': {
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
                    password: { type: 'string', example: 'password123' }
                  }
                }
              }
            }
          },
          responses: {
            200: {
              description: 'Login effettuato con successo',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } } }
            },
            401: { description: 'Credenziali non valide', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } }
          }
        }
      },
      '/api/v1/users': {
        get: {
          tags: ['Users'],
          summary: 'Lista utenti',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } }
          ],
          responses: {
            200: {
              description: 'Lista utenti',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      users: { type: 'array', items: { $ref: '#/components/schemas/User' } },
                      total: { type: 'integer' },
                      page: { type: 'integer' }
                    }
                  }
                }
              }
            },
            401: { description: 'Non autorizzato' }
          }
        }
      },
      '/api/v1/users/{id}': {
        get: {
          tags: ['Users'],
          summary: 'Dettaglio utente',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            200: { description: 'Utente trovato', content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } },
            404: { description: 'Utente non trovato' }
          }
        }
      },
      '/api/v1/bookings': {
        get: {
          tags: ['Bookings'],
          summary: 'Lista prenotazioni',
          security: [{ bearerAuth: [] }],
          responses: {
            200: {
              description: 'Lista prenotazioni',
              content: {
                'application/json': {
                  schema: { type: 'array', items: { $ref: '#/components/schemas/Booking' } }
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
                  required: ['skillId', 'amount'],
                  properties: {
                    skillId: { type: 'string' },
                    amount: { type: 'number' },
                    notes: { type: 'string' }
                  }
                }
              }
            }
          },
          responses: {
            201: { description: 'Prenotazione creata', content: { 'application/json': { schema: { $ref: '#/components/schemas/Booking' } } } },
            400: { description: 'Dati non validi' }
          }
        }
      },
      '/api/v1/bookings/{id}': {
        get: {
          tags: ['Bookings'],
          summary: 'Dettaglio prenotazione',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            200: { description: 'Prenotazione trovata', content: { 'application/json': { schema: { $ref: '#/components/schemas/Booking' } } } },
            404: { description: 'Prenotazione non trovata' }
          }
        },
        put: {
          tags: ['Bookings'],
          summary: 'Aggiorna prenotazione',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: {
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
            200: { description: 'Prenotazione aggiornata' },
            404: { description: 'Prenotazione non trovata' }
          }
        }
      },
      '/api/v1/skills': {
        get: {
          tags: ['Skills'],
          summary: 'Lista competenze disponibili',
          security: [],
          parameters: [
            { name: 'category', in: 'query', schema: { type: 'string' } },
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } }
          ],
          responses: {
            200: {
              description: 'Lista competenze',
              content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Skill' } } } }
            }
          }
        },
        post: {
          tags: ['Skills'],
          summary: 'Crea nuova competenza',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name', 'price'],
                  properties: {
                    name: { type: 'string' },
                    description: { type: 'string' },
                    price: { type: 'number' },
                    category: { type: 'string' }
                  }
                }
              }
            }
          },
          responses: {
            201: { description: 'Competenza creata', content: { 'application/json': { schema: { $ref: '#/components/schemas/Skill' } } } }
          }
        }
      },
      '/api/v1/payments': {
        get: {
          tags: ['Payments'],
          summary: 'Lista pagamenti',
          security: [{ bearerAuth: [] }],
          responses: {
            200: {
              description: 'Lista pagamenti',
              content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Payment' } } } }
            }
          }
        },
        post: {
          tags: ['Payments'],
          summary: 'Inizia pagamento',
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
            201: { description: 'Pagamento iniziato', content: { 'application/json': { schema: { $ref: '#/components/schemas/Payment' } } } }
          }
        }
      },
      '/api/v1/reviews': {
        get: {
          tags: ['Reviews'],
          summary: 'Lista recensioni',
          security: [],
          parameters: [
            { name: 'targetId', in: 'query', schema: { type: 'string' } }
          ],
          responses: {
            200: {
              description: 'Lista recensioni',
              content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Review' } } } }
            }
          }
        },
        post: {
          tags: ['Reviews'],
          summary: 'Crea recensione',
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
                    comment: { type: 'string' }
                  }
                }
              }
            }
          },
          responses: {
            201: { description: 'Recensione creata', content: { 'application/json': { schema: { $ref: '#/components/schemas/Review' } } } }
          }
        }
      },
      '/api/v1/notifications': {
        get: {
          tags: ['Notifications'],
          summary: 'Lista notifiche utente',
          security: [{ bearerAuth: [] }],
          responses: {
            200: {
              description: 'Lista notifiche',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        message: { type: 'string' },
                        read: { type: 'boolean' },
                        createdAt: { type: 'string', format: 'date-time' }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      },
      '/api/v1/escrow': {
        post: {
          tags: ['Escrow'],
          summary: 'Crea escrow per transazione',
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
            201: {
              description: 'Escrow creato',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      escrowId: { type: 'string' },
                      address: { type: 'string' },
                      amount: { type: 'number' },
                      status: { type: 'string' }
                    }
                  }
                }
              }
            }
          }
        }
      },
      '/api/v1/fees': {
        get: {
          tags: ['Fees'],
          summary: 'Ottieni struttura commissioni',
          security: [],
          responses: {
            200: {
              description: 'Struttura commissioni',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      platformFee: { type: 'number', description: 'Percentuale commissione piattaforma' },
                      minFee: { type: 'number' },
                      maxFee: { type: 'number' }
                    }
                  }
                }
              }
            }
          }
        }
      },
      '/api/v1/admin/stats': {
        get: {
          tags: ['Admin'],
          summary: 'Statistiche piattaforma (admin)',
          security: [{ bearerAuth: [] }],
          responses: {
            200: {
              description: 'Statistiche',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      totalUsers: { type: 'integer' },
                      totalBookings: { type: 'integer' },
                      totalRevenue: { type: 'number' },
                      activeSkills: { type: 'integer' }
                    }
                  }
                }
              }
            },
            403: { description: 'Accesso negato - richiesti privilegi admin' }
          }
        }
      }
    }
  },
  apis: []
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
    