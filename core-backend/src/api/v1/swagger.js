
const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API Documentazione Interattiva',
      version: '1.0.0',
      description: 'Documentazione API interattiva per la piattaforma. Esplora e testa tutti gli endpoint disponibili.',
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
        description: 'API v1 - Produzione'
      },
      {
        url: 'http://localhost:3000/api/v1',
        description: 'API v1 - Sviluppo locale'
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
            id: { type: 'string' },
            bookingId: { type: 'string' },
            rating: { type: 'integer', minimum: 1, maximum: 5 },
            comment: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        Payment: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            bookingId: { type: 'string' },
            amount: { type: 'number' },
            currency: { type: 'string', default: 'XMR' },
            status: {
              type: 'string',
              enum: ['pending', 'completed', 'failed']
            },
            txHash: { type: 'string', description: 'Hash transazione Monero' }
          }
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string', description: 'Messaggio di errore' },
            code: { type: 'integer', description: 'Codice errore HTTP' }
          }
        },
        AuthResponse: {
          type: 'object',
          properties: {
            token: { type: 'string', description: 'JWT token di autenticazione' },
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
      { name: 'Payments', description: 'Gestione pagamenti Monero' },
      { name: 'Reviews', description: 'Gestione recensioni' },
      { name: 'Escrow', description: 'Gestione escrow' },
      { name: 'Admin', description: 'Pannello amministrativo' }
    ],
    paths: {
      '/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Registra nuovo utente',
          description: 'Crea un nuovo account utente nella piattaforma',
          security: [],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['username', 'email', 'password'],
                  properties: {
                    username: { type: 'string', minLength: 3, example: 'mario_rossi' },
                    email: { type: 'string', format: 'email', example: 'mario@example.com' },
                    password: { type: 'string', minLength: 8, example: 'Password123!' }
                  }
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
      '/users': {
        get: {
          tags: ['Users'],
          summary: 'Lista utenti',
          description: 'Recupera la lista di tutti gli utenti (solo admin)',
          responses: {
            200: {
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
            401: { description: 'Non autorizzato' },
            403: { description: 'Accesso negato' }
          }
        }
      },
      '/users/{id}': {
        get: {
          tags: ['Users'],
          summary: 'Dettaglio utente',
          description: 'Recupera i dettagli di un utente specifico',
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              schema: { type: 'string' },
              description: 'ID utente'
            }
          ],
          responses: {
            200: {
              description: 'Dettagli utente',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/User' }
                }
              }
            },
            404: { description: 'Utente non trovato' }
          }
        }
      },
      '/bookings': {
        get: {
          tags: ['Bookings'],
          summary: 'Lista prenotazioni',
          description: 'Recupera le prenotazioni dell\'utente autenticato',
          parameters: [
            {
              name: 'status',
              in: 'query',
              schema: {
                type: 'string',
                enum: ['pending', 'confirmed', 'completed', 'cancelled']
              },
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
              description: 'Risultati per pagina'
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
            },
            401: { description: 'Non autorizzato' }
          }
        },
        post: {
          tags: ['Bookings'],
          summary: 'Crea prenotazione',
          description: 'Crea una nuova prenotazione per una skill',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['skillId', 'scheduledAt'],
                  properties: {
                    skillId: { type: 'string', description: 'ID della skill' },
                    scheduledAt: { type: 'string', format: 'date-time', description: 'Data/ora prenotazione' },
                    notes: { type: 'string', description: 'Note aggiuntive' }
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
            },
            400: { description: 'Dati non validi' },
            401: { description: 'Non autorizzato' }
          }
        }
      },
      '/bookings/{id}': {
        get: {
          tags: ['Bookings'],
          summary: 'Dettaglio prenotazione',
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              schema: { type: 'string' }
            }
          ],
          responses: {
            200: {
              description: 'Dettagli prenotazione',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Booking' }
                }
              }
            },
            404: { description: 'Prenotazione non trovata' }
          }
        },
        put: {
          tags: ['Bookings'],
          summary: 'Aggiorna prenotazione',
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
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
            200: {
              description: 'Prenotazione aggiornata',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Booking' }
                }
              }
            },
            404: { description: 'Prenotazione non trovata' }
          }
        }
      },
      '/skills': {
        get: {
          tags: ['Skills'],
          summary: 'Lista skills disponibili',
          description: 'Recupera tutte le skills disponibili sulla piattaforma',
          security: [],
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
              description: 'Ricerca per nome o descrizione'
            }
          ],
          responses: {
            200: {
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
          summary: 'Crea nuova skill',
          description: 'Pubblica una nuova skill sulla piattaforma',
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
            201: {
              description: 'Skill creata',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Skill' }
                }
              }
            },
            400: { description: 'Dati non validi' }
          }
        }
      },
      '/payments/create': {
        post: {
          tags: ['Payments'],
          summary: 'Crea pagamento Monero',
          description: 'Inizia un pagamento in Monero per una prenotazione',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['bookingId'],
                  properties: {
                    bookingId: { type: 'string', description: 'ID prenotazione da pagare' }
                  }
                }
              }
            }
          },
          responses: {
            200: {
              description: 'Dettagli pagamento',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      address: { type: 'string', description: 'Indirizzo Monero per il pagamento' },
                      amount: { type: 'number', description: 'Importo in XMR' },
                      paymentId: { type: 'string' },
                      expiresAt: { type: 'string', format: 'date-time' }
                    }
                  }
                }
              }
            },
            400: { description: 'Prenotazione non valida' }
          }
        }
      },
      '/payments/status/{paymentId}': {
        get: {
          tags: ['Payments'],
          summary: 'Stato pagamento',
          description: 'Verifica lo stato di un pagamento Monero',
          parameters: [
            {
              name: 'paymentId',
              in: 'path',
              required: true,
              schema: { type: 'string' },
              description: 'ID del pagamento'
            }
          ],
          responses: {
            200: {
              description: 'Stato pagamento',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Payment' }
                }
              }
            },
            404: { description: 'Pagamento non trovato' }
          }
        }
      },
      '/reviews': {
        post: {
          tags: ['Reviews'],
          summary: 'Crea recensione',
          description: 'Pubblica una recensione per una prenotazione completata',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['bookingId', 'rating'],
                  properties: {
                    bookingId: { type: 'string' },
                    rating: { type: 'integer', minimum: 1, maximum: 5, example: 5 },
                    comment: { type: 'string', example: 'Ottimo servizio!' }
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
            },
            400: { description: 'Dati non validi o prenotazione non completata' }
          }
        }
      },
      '/escrow/create': {
        post: {
          tags: ['Escrow'],
          summary: 'Crea escrow',
          description: 'Crea un contratto escrow per proteggere la transazione',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['bookingId', 'amount'],
                  properties: {
                    bookingId: { type: 'string' },
                    amount: { type: 'number', description: 'Importo in XMR' }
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
      '/admin/stats': {
        get: {
          tags: ['Admin'],
          summary: 'Statistiche piattaforma',
          description: 'Recupera statistiche generali della piattaforma (solo admin)',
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
            403: { description: 'Accesso negato - solo admin' }
          }
        }
      }
    }
  },
  apis: []
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
