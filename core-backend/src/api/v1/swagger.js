
const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API Documentazione Interattiva',
      version: '1.0.0',
      description: 'Documentazione API interattiva per il backend della piattaforma. Esplora e testa tutti gli endpoint disponibili.',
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
            status: { type: 'string', enum: ['pending', 'confirmed', 'completed', 'cancelled'] },
            amount: { type: 'number', description: 'Importo in XMR' },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        Skill: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string', description: 'Nome competenza' },
            description: { type: 'string', description: 'Descrizione competenza' },
            price: { type: 'number', description: 'Prezzo in XMR' },
            userId: { type: 'string', description: 'ID del fornitore' }
          }
        },
        Review: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            rating: { type: 'integer', minimum: 1, maximum: 5 },
            comment: { type: 'string' },
            userId: { type: 'string' },
            targetId: { type: 'string' }
          }
        },
        Payment: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            amount: { type: 'number', description: 'Importo in XMR' },
            address: { type: 'string', description: 'Indirizzo Monero' },
            status: { type: 'string', enum: ['pending', 'completed', 'failed'] },
            txHash: { type: 'string', description: 'Hash transazione' }
          }
        },
        Escrow: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            amount: { type: 'number' },
            buyer: { type: 'string' },
            seller: { type: 'string' },
            status: { type: 'string', enum: ['active', 'released', 'disputed', 'refunded'] }
          }
        },
        Quote: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            amount: { type: 'number' },
            currency: { type: 'string' },
            expiresAt: { type: 'string', format: 'date-time' }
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
    security: [
      { bearerAuth: [] }
    ],
    tags: [
      { name: 'Auth', description: 'Autenticazione e registrazione utenti' },
      { name: 'Users', description: 'Gestione utenti' },
      { name: 'Bookings', description: 'Prenotazioni servizi' },
      { name: 'Skills', description: 'Competenze e servizi offerti' },
      { name: 'Reviews', description: 'Recensioni e valutazioni' },
      { name: 'Payments', description: 'Pagamenti Monero' },
      { name: 'Escrow', description: 'Gestione escrow' },
      { name: 'Notifications', description: 'Notifiche utente' },
      { name: 'Admin', description: 'Pannello amministrativo' },
      { name: 'Quotes', description: 'Preventivi' },
      { name: 'Fee', description: 'Commissioni piattaforma' }
    ],
    paths: {
      '/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Registrazione nuovo utente',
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
                    username: { type: 'string', example: 'mario_rossi' },
                    email: { type: 'string', format: 'email', example: 'mario@example.com' },
                    password: { type: 'string', minLength: 8, example: 'password123' }
                  }
                }
              }
            }
          },
          responses: {
            '201': {
              description: 'Utente creato con successo',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/AuthResponse' }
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
                    password: { type: 'string', example: 'password123' }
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
                  schema: { $ref: '#/components/schemas/AuthResponse' }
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
          description: 'Recupera la lista di tutti gli utenti (richiede autenticazione admin)',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 }, description: 'Numero pagina' },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 }, description: 'Risultati per pagina' }
          ],
          responses: {
            '200': {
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
            '401': { description: 'Non autenticato' },
            '403': { description: 'Accesso negato' }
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
            { name: 'id', in: 'path', required: true, schema: { type: 'string' }, description: 'ID utente' }
          ],
          responses: {
            '200': {
              description: 'Dettagli utente',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/User' }
                }
              }
            },
            '404': { description: 'Utente non trovato' }
          }
        },
        put: {
          tags: ['Users'],
          summary: 'Aggiorna utente',
          description: 'Aggiorna i dati di un utente',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } }
          ],
          requestBody: {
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
            '200': { description: 'Utente aggiornato' },
            '404': { description: 'Utente non trovato' }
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
            { name: 'status', in: 'query', schema: { type: 'string', enum: ['pending', 'confirmed', 'completed', 'cancelled'] } },
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } }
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
            }
          }
        },
        post: {
          tags: ['Bookings'],
          summary: 'Crea prenotazione',
          description: 'Crea una nuova prenotazione per un servizio',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['skillId', 'date'],
                  properties: {
                    skillId: { type: 'string', description: 'ID della competenza/servizio' },
                    date: { type: 'string', format: 'date-time', description: 'Data prenotazione' },
                    notes: { type: 'string', description: 'Note aggiuntive' }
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
            '400': { description: 'Dati non validi' }
          }
        }
      },
      '/bookings/{id}': {
        get: {
          tags: ['Bookings'],
          summary: 'Dettaglio prenotazione',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } }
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
            '404': { description: 'Prenotazione non trovata' }
          }
        },
        patch: {
          tags: ['Bookings'],
          summary: 'Aggiorna stato prenotazione',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } }
          ],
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
            '200': { description: 'Stato aggiornato' },
            '404': { description: 'Prenotazione non trovata' }
          }
        }
      },
      '/skills': {
        get: {
          tags: ['Skills'],
          summary: 'Lista competenze',
          description: 'Recupera tutte le competenze/servizi disponibili',
          security: [],
          parameters: [
            { name: 'category', in: 'query', schema: { type: 'string' }, description: 'Filtra per categoria' },
            { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Ricerca testuale' },
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } }
          ],
          responses: {
            '200': {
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
          summary: 'Crea competenza',
          description: 'Pubblica una nuova competenza/servizio',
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
                    category: { type: 'string', example: 'Technology' }
                  }
                }
              }
            }
          },
          responses: {
            '201': {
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
      '/reviews': {
        get: {
          tags: ['Reviews'],
          summary: 'Lista recensioni',
          security: [],
          parameters: [
            { name: 'targetId', in: 'query', schema: { type: 'string' }, description: 'ID utente/servizio da recensire' }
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
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['rating', 'targetId'],
                  properties: {
                    rating: { type: 'integer', minimum: 1, maximum: 5, example: 5 },
                    comment: { type: 'string', example: 'Ottimo servizio!' },
                    targetId: { type: 'string', description: 'ID utente o servizio recensito' }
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
          summary: 'Crea pagamento Monero',
          description: 'Genera un indirizzo Monero per ricevere pagamenti',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['amount', 'bookingId'],
                  properties: {
                    amount: { type: 'number', description: 'Importo in XMR', example: 0.05 },
                    bookingId: { type: 'string', description: 'ID prenotazione associata' }
                  }
                }
              }
            }
          },
          responses: {
            '200': {
              description: 'Indirizzo pagamento generato',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Payment' }
                }
              }
            }
          }
        }
      },
      '/payments/status/{id}': {
        get: {
          tags: ['Payments'],
          summary: 'Stato pagamento',
          description: 'Verifica lo stato di un pagamento',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' }, description: 'ID pagamento' }
          ],
          responses: {
            '200': {
              description: 'Stato pagamento',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Payment' }
                }
              }
            },
            '404': { description: 'Pagamento non trovato' }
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
                  required: ['amount', 'sellerId', 'bookingId'],
                  properties: {
                    amount: { type: 'number', description: 'Importo in XMR' },
                    sellerId: { type: 'string', description: 'ID venditore' },
                    bookingId: { type: 'string', description: 'ID prenotazione' }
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
          summary: 'Rilascia escrow',
          description: 'Rilascia i fondi dell\'escrow al venditore',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } }
          ],
          responses: {
            '200': { description: 'Fondi rilasciati' },
            '404': { description: 'Escrow non trovato' },
            '403': { description: 'Non autorizzato' }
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
            { name: 'unread', in: 'query', schema: { type: 'boolean' }, description: 'Filtra solo non lette' }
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
          summary: 'Ottieni commissioni',
          description: 'Recupera le commissioni della piattaforma',
          security: [],
          responses: {
            '200': {
              description: 'Commissioni piattaforma',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      platformFee: { type: 'number', description: 'Percentuale commissione piattaforma' },
                      minFee: { type: 'number', description: 'Commissione minima in XMR' }
                    }
                  }
                }
              }
            }
          }
        }
      },
      '/quotes': {
        post: {
          tags: ['Quotes'],
          summary: 'Richiedi preventivo',
          description: 'Richiede un preventivo per un servizio',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['skillId', 'description'],
                  properties: {
                    skillId: { type: 'string' },
                    description: { type: 'string', description: 'Descrizione del lavoro richiesto' }
                  }
                }
              }
            }
          },
          responses: {
            '201': {
              description: 'Preventivo creato',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Quote' }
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
          description: 'Recupera le statistiche generali della piattaforma (solo admin)',
          security: [{ bearerAuth: [] }],
          responses: {
            '200': {
              description: 'Statistiche',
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
            },
            '403': { description: 'Accesso negato - richiede ruolo admin' }
          }
        }
      }
    }
  },
  apis: []
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
    