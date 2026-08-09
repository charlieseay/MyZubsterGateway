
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
        Error: {
          type: 'object',
          properties: {
            error: {
              type: 'string',
              description: 'Messaggio di errore'
            },
            message: {
              type: 'string',
              description: 'Dettagli aggiuntivi'
            }
          }
        },
        User: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'ID univoco utente' },
            username: { type: 'string', description: 'Nome utente' },
            email: { type: 'string', format: 'email', description: 'Email utente' },
            role: { type: 'string', enum: ['user', 'admin'], description: 'Ruolo utente' },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        Booking: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'ID prenotazione' },
            userId: { type: 'string', description: 'ID utente' },
            skillId: { type: 'string', description: 'ID competenza' },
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
            id: { type: 'string', description: 'ID competenza' },
            name: { type: 'string', description: 'Nome competenza' },
            description: { type: 'string', description: 'Descrizione' },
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
            currency: { type: 'string', enum: ['XMR', 'BTC'], description: 'Valuta' },
            status: {
              type: 'string',
              enum: ['pending', 'completed', 'failed'],
              description: 'Stato pagamento'
            },
            txHash: { type: 'string', description: 'Hash transazione' }
          }
        },
        Review: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'ID recensione' },
            userId: { type: 'string', description: 'ID recensore' },
            targetId: { type: 'string', description: 'ID soggetto recensito' },
            rating: { type: 'integer', minimum: 1, maximum: 5, description: 'Valutazione 1-5' },
            comment: { type: 'string', description: 'Commento' },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        Escrow: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'ID escrow' },
            buyer: { type: 'string', description: 'ID acquirente' },
            seller: { type: 'string', description: 'ID venditore' },
            amount: { type: 'number', description: 'Importo bloccato' },
            status: {
              type: 'string',
              enum: ['active', 'released', 'disputed', 'refunded'],
              description: 'Stato escrow'
            }
          }
        },
        AuthLogin: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', format: 'password' }
          }
        },
        AuthRegister: {
          type: 'object',
          required: ['username', 'email', 'password'],
          properties: {
            username: { type: 'string', minLength: 3 },
            email: { type: 'string', format: 'email' },
            password: { type: 'string', format: 'password', minLength: 8 }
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
    security: [
      { bearerAuth: [] }
    ],
    tags: [
      { name: 'Auth', description: 'Autenticazione e registrazione' },
      { name: 'Users', description: 'Gestione utenti' },
      { name: 'Bookings', description: 'Gestione prenotazioni' },
      { name: 'Skills', description: 'Competenze disponibili' },
      { name: 'Payments', description: 'Pagamenti e transazioni' },
      { name: 'Reviews', description: 'Recensioni e valutazioni' },
      { name: 'Escrow', description: 'Servizio escrow' },
      { name: 'Notifications', description: 'Notifiche' },
      { name: 'Admin', description: 'Pannello amministrativo' },
      { name: 'Fee', description: 'Commissioni' }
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
                schema: { $ref: '#/components/schemas/AuthRegister' },
                example: {
                  username: 'mario_rossi',
                  email: 'mario@example.com',
                  password: 'SecurePass123!'
                }
              }
            }
          },
          responses: {
            201: {
              description: 'Utente registrato con successo',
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
          description: 'Autenticazione con email e password, restituisce JWT token',
          security: [],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/AuthLogin' },
                example: {
                  email: 'mario@example.com',
                  password: 'SecurePass123!'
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
      '/users/profile': {
        get: {
          tags: ['Users'],
          summary: 'Ottieni profilo utente corrente',
          description: 'Restituisce i dati del profilo dell\'utente autenticato',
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
        },
        put: {
          tags: ['Users'],
          summary: 'Aggiorna profilo utente',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    username: { type: 'string' },
                    email: { type: 'string', format: 'email' }
                  }
                }
              }
            }
          },
          responses: {
            200: {
              description: 'Profilo aggiornato',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/User' }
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
          description: 'Restituisce tutte le prenotazioni dell\'utente autenticato',
          security: [{ bearerAuth: [] }],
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
                  required: ['skillId'],
                  properties: {
                    skillId: { type: 'string', description: 'ID competenza da prenotare' },
                    notes: { type: 'string', description: 'Note aggiuntive' },
                    scheduledAt: { type: 'string', format: 'date-time', description: 'Data/ora pianificata' }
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
            400: {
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
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              schema: { type: 'string' },
              description: 'ID prenotazione'
            }
          ],
          responses: {
            200: {
              description: 'Dettaglio prenotazione',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Booking' }
                }
              }
            },
            404: {
              description: 'Prenotazione non trovata',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Error' }
                }
              }
            }
          }
        },
        patch: {
          tags: ['Bookings'],
          summary: 'Aggiorna stato prenotazione',
          security: [{ bearerAuth: [] }],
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
                    }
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
        },
        post: {
          tags: ['Skills'],
          summary: 'Aggiungi nuova competenza',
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
            201: {
              description: 'Competenza creata',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Skill' }
                }
              }
            }
          }
        }
      },
      '/payments': {
        get: {
          tags: ['Payments'],
          summary: 'Lista pagamenti',
          security: [{ bearerAuth: [] }],
          responses: {
            200: {
              description: 'Lista pagamenti',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/Payment' }
                  }
                }
              }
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
                  required: ['bookingId', 'amount', 'currency'],
                  properties: {
                    bookingId: { type: 'string' },
                    amount: { type: 'number' },
                    currency: { type: 'string', enum: ['XMR', 'BTC'] }
                  }
                }
              }
            }
          },
          responses: {
            201: {
              description: 'Pagamento iniziato',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Payment' }
                }
              }
            }
          }
        }
      },
      '/payments/{id}/verify': {
        post: {
          tags: ['Payments'],
          summary: 'Verifica pagamento',
          security: [{ bearerAuth: [] }],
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
              description: 'Stato verifica pagamento',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      verified: { type: 'boolean' },
                      confirmations: { type: 'integer' },
                      payment: { $ref: '#/components/schemas/Payment' }
                    }
                  }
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
          parameters: [
            {
              name: 'targetId',
              in: 'query',
              schema: { type: 'string' },
              description: 'ID soggetto recensito'
            }
          ],
          responses: {
            200: {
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
          summary: 'Aggiungi recensione',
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
      '/escrow': {
        post: {
          tags: ['Escrow'],
          summary: 'Crea escrow',
          description: 'Crea un contratto escrow per proteggere la transazione',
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
                    arbiter: { type: 'string', description: 'ID arbitro (opzionale)' }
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
                  schema: { $ref: '#/components/schemas/Escrow' }
                }
              }
            }
          }
        }
      },
      '/escrow/{id}/release': {
        post: {
          tags: ['Escrow'],
          summary: 'Rilascia fondi escrow',
          security: [{ bearerAuth: [] }],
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
              description: 'Fondi rilasciati',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Escrow' }
                }
              }
            }
          }
        }
      },
      '/escrow/{id}/dispute': {
        post: {
          tags: ['Escrow'],
          summary: 'Apri disputa escrow',
          security: [{ bearerAuth: [] }],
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
                  required: ['reason'],
                  properties: {
                    reason: { type: 'string', description: 'Motivo della disputa' }
                  }
                }
              }
            }
          },
          responses: {
            200: {
              description: 'Disputa aperta',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Escrow' }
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
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: 'unread',
              in: 'query',
              schema: { type: 'boolean' },
              description: 'Solo non lette'
            }
          ],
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
                        type: { type: 'string' },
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
      '/fee': {
        get: {
          tags: ['Fee'],
          summary: 'Ottieni commissioni correnti',
          security: [],
          responses: {
            200: {
              description: 'Struttura commissioni',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      platformFee: { type: 'number', description: 'Commissione piattaforma (%)' },
                      escrowFee: { type: 'number', description: 'Commissione escrow (%)' },
                      minFee: { type: 'number', description: 'Commissione minima in XMR' }
                    }
                  }
                }
              }
            }
          }
        }
      },
      '/admin/users': {
        get: {
          tags: ['Admin'],
          summary: 'Lista tutti gli utenti (Admin)',
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: 'page',
              in: 'query',
              schema: { type: 'integer', default: 1 }
            },
            {
              name: 'limit',
              in: 'query',
              schema: { type: 'integer', default: 50 }
            }
          ],
          responses: {
            200: {
              description: 'Lista utenti',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      users: {
                        type: 'array',
                        items: { $ref: '#/components/schemas/User' }
                      },
                      total: { type: 'integer' }
                    }
                  }
                }
              }
            },
            403: {
              description: 'Accesso negato',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Error' }
                }
              }
            }
          }
        }
      },
      '/admin/stats': {
        get: {
          tags: ['Admin'],
          summary: 'Statistiche piattaforma (Admin)',
          security: [{ bearerAuth: [] }],
          responses: {
            200: {
              description: 'Statistiche generali',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      totalUsers: { type: 'integer' },
                      totalBookings: { type: 'integer' },
                      totalRevenue: { type: 'number' },
                      activeEscrows: { type: 'integer' }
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
  apis: []
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
