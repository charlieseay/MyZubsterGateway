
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
            id: { type: 'string', description: 'ID utente' },
            username: { type: 'string', description: 'Nome utente' },
            email: { type: 'string', format: 'email', description: 'Email utente' },
            role: { type: 'string', enum: ['user', 'admin'], description: 'Ruolo utente' },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        Token: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string', description: 'Nome del token' },
            symbol: { type: 'string', description: 'Simbolo del token' },
            totalSupply: { type: 'number', description: 'Fornitura totale' },
            tokenPrice: { type: 'number', description: 'Prezzo per token' },
            status: { type: 'string', enum: ['active', 'inactive'], description: 'Stato del token' },
            issuer: { type: 'string', description: 'ID dell\'emittente' },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        Order: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            status: { type: 'string', enum: ['pending', 'completed', 'cancelled'] },
            moneroAddress: { type: 'string', description: 'Indirizzo Monero' },
            moneroAmount: { type: 'number', description: 'Importo in XMR' },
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
            scheduledAt: { type: 'string', format: 'date-time' },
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
            category: { type: 'string' },
            provider: { type: 'string', description: 'ID del fornitore' }
          }
        },
        Review: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            rating: { type: 'integer', minimum: 1, maximum: 5 },
            comment: { type: 'string' },
            reviewer: { type: 'string' },
            target: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        Escrow: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            amount: { type: 'number' },
            buyer: { type: 'string' },
            seller: { type: 'string' },
            arbiter: { type: 'string' },
            status: { type: 'string', enum: ['active', 'released', 'disputed', 'refunded'] }
          }
        },
        Payment: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            amount: { type: 'number' },
            currency: { type: 'string' },
            status: { type: 'string' },
            txHash: { type: 'string' }
          }
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string', description: 'Messaggio di errore' },
            message: { type: 'string', description: 'Dettagli errore' },
            code: { type: 'integer', description: 'Codice errore HTTP' }
          }
        },
        AuthResponse: {
          type: 'object',
          properties: {
            token: { type: 'string', description: 'JWT token di autenticazione' },
            user: { $ref: '#/components/schemas/User' }
          }
        },
        LoginRequest: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 6 }
          }
        },
        RegisterRequest: {
          type: 'object',
          required: ['username', 'email', 'password'],
          properties: {
            username: { type: 'string', minLength: 3 },
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 6 }
          }
        }
      },
      responses: {
        UnauthorizedError: {
          description: 'Token di autenticazione mancante o non valido',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Error' }
            }
          }
        },
        NotFoundError: {
          description: 'Risorsa non trovata',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Error' }
            }
          }
        },
        ValidationError: {
          description: 'Errore di validazione dei dati',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Error' }
            }
          }
        }
      }
    },
    security: [
      { bearerAuth: [] }
    ],
    tags: [
      { name: 'Auth', description: 'Autenticazione e autorizzazione' },
      { name: 'Users', description: 'Gestione utenti' },
      { name: 'Bookings', description: 'Prenotazioni servizi' },
      { name: 'Skills', description: 'Competenze e servizi disponibili' },
      { name: 'Payments', description: 'Gestione pagamenti' },
      { name: 'Reviews', description: 'Recensioni e valutazioni' },
      { name: 'Escrow', description: 'Servizio escrow per transazioni sicure' },
      { name: 'Tokens', description: 'Gestione token digitali' },
      { name: 'Orders', description: 'Gestione ordini' },
      { name: 'Admin', description: 'Pannello amministrativo' }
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
                schema: { $ref: '#/components/schemas/RegisterRequest' },
                example: {
                  username: 'mario_rossi',
                  email: 'mario@example.com',
                  password: 'password123'
                }
              }
            }
          },
          responses: {
            '201': {
              description: 'Utente registrato con successo',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/AuthResponse' }
                }
              }
            },
            '400': { $ref: '#/components/responses/ValidationError' },
            '409': {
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
          summary: 'Login utente',
          description: 'Autentica un utente e restituisce un JWT token',
          security: [],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/LoginRequest' },
                example: {
                  email: 'mario@example.com',
                  password: 'password123'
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
          description: 'Recupera la lista di tutti gli utenti (solo admin)',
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
            '401': { $ref: '#/components/responses/UnauthorizedError' }
          }
        }
      },
      '/users/{id}': {
        get: {
          tags: ['Users'],
          summary: 'Profilo utente',
          description: 'Recupera il profilo di un utente specifico',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' }, description: 'ID utente' }
          ],
          responses: {
            '200': {
              description: 'Profilo utente',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/User' }
                }
              }
            },
            '401': { $ref: '#/components/responses/UnauthorizedError' },
            '404': { $ref: '#/components/responses/NotFoundError' }
          }
        }
      },
      '/bookings': {
        get: {
          tags: ['Bookings'],
          summary: 'Lista prenotazioni',
          description: 'Recupera le prenotazioni dell\'utente autenticato',
          security: [{ bearerAuth: [] }],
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
            '401': { $ref: '#/components/responses/UnauthorizedError' }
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
                  required: ['skillId', 'scheduledAt'],
                  properties: {
                    skillId: { type: 'string', description: 'ID del servizio' },
                    scheduledAt: { type: 'string', format: 'date-time', description: 'Data/ora prenotazione' },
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
            '400': { $ref: '#/components/responses/ValidationError' },
            '401': { $ref: '#/components/responses/UnauthorizedError' }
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
            '401': { $ref: '#/components/responses/UnauthorizedError' },
            '404': { $ref: '#/components/responses/NotFoundError' }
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
                    status: { type: 'string', enum: ['confirmed', 'cancelled'] },
                    scheduledAt: { type: 'string', format: 'date-time' }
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
            },
            '401': { $ref: '#/components/responses/UnauthorizedError' },
            '404': { $ref: '#/components/responses/NotFoundError' }
          }
        }
      },
      '/skills': {
        get: {
          tags: ['Skills'],
          summary: 'Lista competenze/servizi',
          description: 'Recupera tutti i servizi disponibili sulla piattaforma',
          security: [],
          parameters: [
            { name: 'category', in: 'query', schema: { type: 'string' }, description: 'Filtra per categoria' },
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } }
          ],
          responses: {
            '200': {
              description: 'Lista servizi',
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
          summary: 'Crea nuovo servizio',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name', 'description', 'price'],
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
            '201': {
              description: 'Servizio creato',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Skill' }
                }
              }
            },
            '401': { $ref: '#/components/responses/UnauthorizedError' }
          }
        }
      },
      '/payments': {
        get: {
          tags: ['Payments'],
          summary: 'Lista pagamenti',
          security: [{ bearerAuth: [] }],
          responses: {
            '200': {
              description: 'Lista pagamenti utente',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/Payment' }
                  }
                }
              }
            },
            '401': { $ref: '#/components/responses/UnauthorizedError' }
          }
        },
        post: {
          tags: ['Payments'],
          summary: 'Crea pagamento',
          description: 'Inizia un nuovo pagamento (supporta Monero/XMR)',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['amount', 'currency', 'bookingId'],
                  properties: {
                    amount: { type: 'number', description: 'Importo' },
                    currency: { type: 'string', enum: ['XMR', 'USD', 'EUR'], description: 'Valuta' },
                    bookingId: { type: 'string', description: 'ID prenotazione' }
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
            },
            '401': { $ref: '#/components/responses/UnauthorizedError' }
          }
        }
      },
      '/reviews': {
        get: {
          tags: ['Reviews'],
          summary: 'Lista recensioni',
          security: [],
          parameters: [
            { name: 'targetId', in: 'query', schema: { type: 'string' }, description: 'ID del soggetto recensito' }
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
                    rating: { type: 'integer', minimum: 1, maximum: 5 },
                    comment: { type: 'string' },
                    targetId: { type: 'string' }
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
            },
            '401': { $ref: '#/components/responses/UnauthorizedError' }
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
                  required: ['amount', 'seller'],
                  properties: {
                    amount: { type: 'number', description: 'Importo in XMR' },
                    seller: { type: 'string', description: 'ID del venditore' },
                    arbiter: { type: 'string', description: 'ID arbitro (opzionale)' }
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
            },
            '401': { $ref: '#/components/responses/UnauthorizedError' }
          }
        }
      },
      '/escrow/{id}/release': {
        post: {
          tags: ['Escrow'],
          summary: 'Rilascia fondi escrow',
          description: 'Rilascia i fondi al venditore dopo conferma',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } }
          ],
          responses: {
            '200': {
              description: 'Fondi rilasciati',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Escrow' }
                }
              }
            },
            '401': { $ref: '#/components/responses/UnauthorizedError' },
            '404': { $ref: '#/components/responses/NotFoundError' }
          }
        }
      },
      '/tokens': {
        get: {
          tags: ['Tokens'],
          summary: 'Lista token attivi',
          description: 'Recupera tutti i token digitali disponibili',
          security: [],
          responses: {
            '200': {
              description: 'Lista token',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/Token' }
                  }
                }
              }
            }
          }
        },
        post: {
          tags: ['Tokens'],
          summary: 'Crea nuovo token',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name', 'symbol', 'totalSupply', 'tokenPrice'],
                  properties: {
                    name: { type: 'string' },
                    symbol: { type: 'string' },
                    totalSupply: { type: 'number' },
                    tokenPrice: { type: 'number' }
                  }
                }
              }
            }
          },
          responses: {
            '201': {
              description: 'Token creato',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Token' }
                }
              }
            },
            '401': { $ref: '#/components/responses/UnauthorizedError' }
          }
        }
      },
      '/tokens/{id}': {
        get: {
          tags: ['Tokens'],
          summary: 'Dettaglio token',
          security: [],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } }
          ],
          responses: {
            '200': {
              description: 'Dettaglio token',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Token' }
                }
              }
            },
            '404': { $ref: '#/components/responses/NotFoundError' }
          }
        }
      },
      '/tokens/{id}/purchase': {
        post: {
          tags: ['Tokens'],
          summary: 'Acquista token',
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
                  required: ['amount'],
                  properties: {
                    amount: { type: 'number', description: 'Quantità da acquistare' },
                    moneroTxid: { type: 'string', description: 'ID transazione Monero' }
                  }
                }
              }
            }
          },
          responses: {
            '200': {
              description: 'Acquisto completato',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      holding: { type: 'object' },
                      message: { type: 'string' }
                    }
                  }
                }
              }
            },
            '401': { $ref: '#/components/responses/UnauthorizedError' },
            '404': { $ref: '#/components/responses/NotFoundError' }
          }
        }
      },
      '/orders': {
        get: {
          tags: ['Orders'],
          summary: 'Lista ordini',
          security: [{ bearerAuth: [] }],
          responses: {
            '200': {
              description: 'Lista ordini',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/Order' }
                  }
                }
              }
            },
            '401': { $ref: '#/components/responses/UnauthorizedError' }
          }
        }
      },
      '/admin/users': {
        get: {
          tags: ['Admin'],
          summary: 'Gestione utenti (Admin)',
          security: [{ bearerAuth: [] }],
          responses: {
            '200': {
              description: 'Lista completa utenti',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/User' }
                  }
                }
              }
            },
            '401': { $ref: '#/components/responses/UnauthorizedError' },
            '403': {
              description: 'Accesso negato - richiesti privilegi admin'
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
    