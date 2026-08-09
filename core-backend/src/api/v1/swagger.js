
const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API Documentazione Interattiva',
      version: '1.0.0',
      description: 'Documentazione API interattiva per il backend principale. Permette di esplorare e testare tutti gli endpoint disponibili.',
      contact: {
        name: 'Supporto API',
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
        description: 'API v1 Server'
      },
      {
        url: '/',
        description: 'Root Server'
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
            id: { type: 'string', description: 'ID prenotazione' },
            userId: { type: 'string', description: 'ID utente' },
            skillId: { type: 'string', description: 'ID skill' },
            status: {
              type: 'string',
              enum: ['pending', 'confirmed', 'completed', 'cancelled'],
              description: 'Stato prenotazione'
            },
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
            userId: { type: 'string', description: 'ID utente proprietario' }
          }
        },
        Review: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'ID recensione' },
            rating: { type: 'integer', minimum: 1, maximum: 5, description: 'Valutazione 1-5' },
            comment: { type: 'string', description: 'Commento recensione' },
            userId: { type: 'string', description: 'ID utente recensore' },
            targetId: { type: 'string', description: 'ID target recensito' }
          }
        },
        Payment: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'ID pagamento' },
            amount: { type: 'number', description: 'Importo in XMR' },
            address: { type: 'string', description: 'Indirizzo Monero' },
            txHash: { type: 'string', description: 'Hash transazione' },
            status: {
              type: 'string',
              enum: ['pending', 'confirmed', 'failed'],
              description: 'Stato pagamento'
            }
          }
        },
        Quote: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'ID preventivo' },
            skillId: { type: 'string', description: 'ID skill' },
            userId: { type: 'string', description: 'ID utente richiedente' },
            amount: { type: 'number', description: 'Importo preventivato' },
            status: {
              type: 'string',
              enum: ['pending', 'accepted', 'rejected'],
              description: 'Stato preventivo'
            }
          }
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string', description: 'Messaggio di errore' },
            code: { type: 'integer', description: 'Codice errore HTTP' }
          }
        },
        Success: {
          type: 'object',
          properties: {
            message: { type: 'string', description: 'Messaggio di successo' },
            data: { type: 'object', description: 'Dati risposta' }
          }
        }
      }
    },
    security: [
      { bearerAuth: [] }
    ],
    tags: [
      { name: 'Auth', description: 'Autenticazione e gestione sessioni' },
      { name: 'Users', description: 'Gestione utenti' },
      { name: 'Skills', description: 'Gestione competenze/skills' },
      { name: 'Bookings', description: 'Gestione prenotazioni' },
      { name: 'Reviews', description: 'Gestione recensioni' },
      { name: 'Payments', description: 'Gestione pagamenti Monero' },
      { name: 'Quotes', description: 'Gestione preventivi' },
      { name: 'Notifications', description: 'Gestione notifiche' },
      { name: 'Admin', description: 'Pannello amministrativo' },
      { name: 'Escrow', description: 'Gestione escrow' }
    ],
    paths: {
      '/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Registrazione nuovo utente',
          description: 'Crea un nuovo account utente nel sistema',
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
            '201': {
              description: 'Utente registrato con successo',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Success' }
                }
              }
            },
            '400': {
              description: 'Dati non validi',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Error' }
                }
              }
            },
            '409': {
              description: 'Utente già esistente',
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
          summary: 'Login utente',
          description: 'Autentica un utente e restituisce un token JWT',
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
            '200': {
              description: 'Login effettuato con successo',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      token: { type: 'string', description: 'Token JWT' },
                      user: { $ref: '#/components/schemas/User' }
                    }
                  }
                }
              }
            },
            '401': {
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
      '/users': {
        get: {
          tags: ['Users'],
          summary: 'Lista utenti',
          description: 'Recupera la lista di tutti gli utenti (richiede autenticazione)',
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: 'page',
              in: 'query',
              description: 'Numero pagina',
              schema: { type: 'integer', default: 1 }
            },
            {
              name: 'limit',
              in: 'query',
              description: 'Elementi per pagina',
              schema: { type: 'integer', default: 20 }
            }
          ],
          responses: {
            '200': {
              description: 'Lista utenti',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/User' }
                  }
                }
              }
            },
            '401': {
              description: 'Non autorizzato',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Error' }
                }
              }
            }
          }
        }
      },
      '/users/{id}': {
        get: {
          tags: ['Users'],
          summary: 'Dettaglio utente',
          description: 'Recupera i dettagli di un utente specifico',
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              description: 'ID utente',
              schema: { type: 'string' }
            }
          ],
          responses: {
            '200': {
              description: 'Dettaglio utente',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/User' }
                }
              }
            },
            '404': {
              description: 'Utente non trovato',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Error' }
                }
              }
            }
          }
        }
      },
      '/skills': {
        get: {
          tags: ['Skills'],
          summary: 'Lista skills',
          description: 'Recupera tutte le competenze disponibili',
          security: [],
          parameters: [
            {
              name: 'category',
              in: 'query',
              description: 'Filtra per categoria',
              schema: { type: 'string' }
            },
            {
              name: 'page',
              in: 'query',
              description: 'Numero pagina',
              schema: { type: 'integer', default: 1 }
            }
          ],
          responses: {
            '200': {
              description: 'Lista skills',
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
        },
        post: {
          tags: ['Skills'],
          summary: 'Crea skill',
          description: 'Crea una nuova competenza',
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
                    description: { type: 'string', example: 'Sviluppo siti web e applicazioni' },
                    price: { type: 'number', example: 0.05, description: 'Prezzo in XMR' },
                    category: { type: 'string', example: 'tecnologia' }
                  }
                }
              }
            }
          },
          responses: {
            '201': {
              description: 'Skill creata',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Skill' }
                }
              }
            },
            '401': {
              description: 'Non autorizzato',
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
          description: 'Recupera le prenotazioni dell\'utente autenticato',
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: 'status',
              in: 'query',
              description: 'Filtra per stato',
              schema: {
                type: 'string',
                enum: ['pending', 'confirmed', 'completed', 'cancelled']
              }
            }
          ],
          responses: {
            '200': {
              description: 'Lista prenotazioni',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/Booking' }
                  }
                }
              }
            },
            '401': {
              description: 'Non autorizzato',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Error' }
                }
              }
            }
          }
        },
        post: {
          tags: ['Bookings'],
          summary: 'Crea prenotazione',
          description: 'Crea una nuova prenotazione per una skill',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['skillId', 'date'],
                  properties: {
                    skillId: { type: 'string', example: '507f1f77bcf86cd799439011' },
                    date: { type: 'string', format: 'date-time', example: '2025-01-15T10:00:00Z' },
                    notes: { type: 'string', example: 'Note aggiuntive per la prenotazione' }
                  }
                }
              }
            }
          },
          responses: {
            '201': {
              description: 'Prenotazione creata',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Booking' }
                }
              }
            },
            '400': {
              description: 'Dati non validi',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Error' }
                }
              }
            }
          }
        }
      },
      '/bookings/{id}': {
        get: {
          tags: ['Bookings'],
          summary: 'Dettaglio prenotazione',
          description: 'Recupera i dettagli di una prenotazione specifica',
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              description: 'ID prenotazione',
              schema: { type: 'string' }
            }
          ],
          responses: {
            '200': {
              description: 'Dettaglio prenotazione',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Booking' }
                }
              }
            },
            '404': {
              description: 'Prenotazione non trovata',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Error' }
                }
              }
            }
          }
        },
        put: {
          tags: ['Bookings'],
          summary: 'Aggiorna prenotazione',
          description: 'Aggiorna lo stato o i dettagli di una prenotazione',
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              description: 'ID prenotazione',
              schema: { type: 'string' }
            }
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: {
                      type: 'string',
                      enum: ['confirmed', 'completed', 'cancelled']
                    },
                    notes: { type: 'string' }
                  }
                }
              }
            }
          },
          responses: {
            '200': {
              description: 'Prenotazione aggiornata',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Booking' }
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
          description: 'Recupera tutte le recensioni',
          security: [],
          parameters: [
            {
              name: 'targetId',
              in: 'query',
              description: 'Filtra per ID target',
              schema: { type: 'string' }
            },
            {
              name: 'rating',
              in: 'query',
              description: 'Filtra per valutazione minima',
              schema: { type: 'integer', minimum: 1, maximum: 5 }
            }
          ],
          responses: {
            '200': {
              description: 'Lista recensioni',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/Review' }
                  }
                }
              }
            }
          }
        },
        post: {
          tags: ['Reviews'],
          summary: 'Crea recensione',
          description: 'Crea una nuova recensione per un utente o servizio',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['targetId', 'rating'],
                  properties: {
                    targetId: { type: 'string', example: '507f1f77bcf86cd799439011' },
                    rating: { type: 'integer', minimum: 1, maximum: 5, example: 5 },
                    comment: { type: 'string', example: 'Ottimo servizio!' },
                    bookingId: { type: 'string', example: '507f1f77bcf86cd799439012' }
                  }
                }
              }
            }
          },
          responses: {
            '201': {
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
      '/payments/create': {
        post: {
          tags: ['Payments'],
          summary: 'Crea pagamento',
          description: 'Crea una nuova richiesta di pagamento in Monero (XMR)',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['bookingId', 'amount'],
                  properties: {
                    bookingId: { type: 'string', example: '507f1f77bcf86cd799439011' },
                    amount: { type: 'number', example: 0.05, description: 'Importo in XMR' }
                  }
                }
              }
            }
          },
          responses: {
            '201': {
              description: 'Pagamento creato',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Payment' }
                }
              }
            }
          }
        }
      },
      '/payments/status/{txHash}': {
        get: {
          tags: ['Payments'],
          summary: 'Stato pagamento',
          description: 'Verifica lo stato di un pagamento tramite hash transazione',
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: 'txHash',
              in: 'path',
              required: true,
              description: 'Hash della transazione Monero',
              schema: { type: 'string' }
            }
          ],
          responses: {
            '200': {
              description: 'Stato pagamento',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Payment' }
                }
              }
            }
          }
        }
      },
      '/quotes': {
        get: {
          tags: ['Quotes'],
          summary: 'Lista preventivi',
          description: 'Recupera i preventivi dell\'utente autenticato',
          security: [{ bearerAuth: [] }],
          responses: {
            '200': {
              description: 'Lista preventivi',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/Quote' }
                  }
                }
              }
            }
          }
        },
        post: {
          tags: ['Quotes'],
          summary: 'Richiedi preventivo',
          description: 'Invia una richiesta di preventivo per una skill',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['skillId', 'description'],
                  properties: {
                    skillId: { type: 'string', example: '507f1f77bcf86cd799439011' },
                    description: { type: 'string', example: 'Ho bisogno di un sito web e-commerce' },
                    budget: { type: 'number', example: 0.5, description: 'Budget massimo in XMR' }
                  }
                }
              }
            }
          },
          responses: {
            '201': {
              description: 'Preventivo richiesto',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Quote' }
                }
              }
            }
          }
        }
      },
      '/notifications': {
        get: {
          tags: ['Notifications'],
          summary: 'Lista notifiche',
          description: 'Recupera le notifiche dell\'utente autenticato',
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: 'unread',
              in: 'query',
              description: 'Filtra solo notifiche non lette',
              schema: { type: 'boolean', default: false }
            }
          ],
          responses: {
            '200': {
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
                        type: { type: 'string' },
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
      '/escrow': {
        post: {
          tags: ['Escrow'],
          summary: 'Crea escrow',
          description: 'Crea un contratto escrow per una transazione sicura',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['bookingId', 'amount'],
                  properties: {
                    bookingId: { type: 'string', example: '507f1f77bcf86cd799439011' },
                    amount: { type: 'number', example: 0.1, description: 'Importo in XMR' },
                    arbiter: { type: 'string', example: '507f1f77bcf86cd799439013', description: 'ID arbitro (opzionale)' }
                  }
                }
              }
            }
          },
          responses: {
            '201': {
              description: 'Escrow creato',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      status: { type: 'string', enum: ['pending', 'funded', 'released', 'disputed'] },
                      amount: { type: 'number' },
                      address: { type: 'string', description: 'Indirizzo escrow Monero' }
                    }
                  }
                }
              }
            }
          }
        }
      },
      '/admin/stats': {
        get: {
          tags: ['Admin'],
          summary: 'Statistiche admin',
          description: 'Recupera le statistiche generali del sistema (solo admin)',
          security: [{ bearerAuth: [] }],
          responses: {
            '200': {
              description: 'Statistiche sistema',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      totalUsers: { type: 'integer' },
                      totalBookings: { type: 'integer' },
                      totalRevenue: { type: 'number', description: 'Entrate totali in XMR' },
                      activeSkills: { type: 'integer' }
                    }
                  }
                }
              }
            },
            '403': {
              description: 'Accesso negato - Solo admin',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Error' }
                }
              }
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
    