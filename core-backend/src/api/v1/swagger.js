
const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API Documentazione Interattiva',
      version: '1.0.0',
      description: 'Documentazione API interattiva per tutti i servizi backend',
      contact: {
        name: 'API Support',
      },
    },
    servers: [
      {
        url: process.env.API_URL || 'http://localhost:3000',
        description: 'Server principale',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Inserisci il token JWT nel formato: Bearer <token>',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            message: {
              type: 'string',
              description: 'Messaggio di errore',
            },
            code: {
              type: 'string',
              description: 'Codice errore',
            },
          },
        },
        User: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            username: { type: 'string' },
            email: { type: 'string', format: 'email' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Booking: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            userId: { type: 'string' },
            serviceId: { type: 'string' },
            status: {
              type: 'string',
              enum: ['pending', 'confirmed', 'completed', 'cancelled'],
            },
            amount: { type: 'number' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Payment: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            orderId: { type: 'string' },
            amount: { type: 'number' },
            currency: { type: 'string' },
            status: {
              type: 'string',
              enum: ['pending', 'completed', 'failed'],
            },
            txHash: { type: 'string' },
          },
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
    tags: [
      { name: 'Auth', description: 'Autenticazione e autorizzazione' },
      { name: 'Users', description: 'Gestione utenti' },
      { name: 'Bookings', description: 'Gestione prenotazioni' },
      { name: 'Payments', description: 'Gestione pagamenti' },
      { name: 'Skills', description: 'Gestione competenze' },
      { name: 'Reviews', description: 'Gestione recensioni' },
      { name: 'Notifications', description: 'Gestione notifiche' },
    ],
    paths: {
      '/api/v1/auth/register': {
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
                    username: { type: 'string', example: 'mario_rossi' },
                    email: { type: 'string', format: 'email', example: 'mario@example.com' },
                    password: { type: 'string', format: 'password', minLength: 8 },
                  },
                },
              },
            },
          },
          responses: {
            201: {
              description: 'Utente registrato con successo',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      token: { type: 'string' },
                      user: { $ref: '#/components/schemas/User' },
                    },
                  },
                },
              },
            },
            400: {
              description: 'Dati non validi',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Error' },
                },
              },
            },
          },
        },
      },
      '/api/v1/auth/login': {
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
                    email: { type: 'string', format: 'email' },
                    password: { type: 'string', format: 'password' },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Login effettuato con successo',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      token: { type: 'string', description: 'JWT token da usare nell\'header Authorization: Bearer <token>' },
                      user: { $ref: '#/components/schemas/User' },
                    },
                  },
                },
              },
            },
            401: {
              description: 'Credenziali non valide',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Error' },
                },
              },
            },
          },
        },
      },
      '/api/v1/users/profile': {
        get: {
          tags: ['Users'],
          summary: 'Ottieni profilo utente corrente',
          security: [{ bearerAuth: [] }],
          responses: {
            200: {
              description: 'Profilo utente',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/User' },
                },
              },
            },
            401: {
              description: 'Non autenticato - usa Authorization: Bearer <token>',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Error' },
                },
              },
            },
          },
        },
      },
      '/api/v1/bookings': {
        get: {
          tags: ['Bookings'],
          summary: 'Lista prenotazioni',
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              in: 'query',
              name: 'status',
              schema: {
                type: 'string',
                enum: ['pending', 'confirmed', 'completed', 'cancelled'],
              },
              description: 'Filtra per stato',
            },
            {
              in: 'query',
              name: 'page',
              schema: { type: 'integer', default: 1 },
            },
            {
              in: 'query',
              name: 'limit',
              schema: { type: 'integer', default: 10 },
            },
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
                        items: { $ref: '#/components/schemas/Booking' },
                      },
                      total: { type: 'integer' },
                      page: { type: 'integer' },
                    },
                  },
                },
              },
            },
            401: {
              description: 'Non autenticato',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Error' },
                },
              },
            },
          },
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
                  required: ['serviceId', 'date'],
                  properties: {
                    serviceId: { type: 'string' },
                    date: { type: 'string', format: 'date-time' },
                    notes: { type: 'string' },
                  },
                },
              },
            },
          },
          responses: {
            201: {
              description: 'Prenotazione creata',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Booking' },
                },
              },
            },
            400: {
              description: 'Dati non validi',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Error' },
                },
              },
            },
            401: {
              description: 'Non autenticato',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Error' },
                },
              },
            },
          },
        },
      },
      '/api/v1/payments': {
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
                    items: { $ref: '#/components/schemas/Payment' },
                  },
                },
              },
            },
            401: {
              description: 'Non autenticato',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Error' },
                },
              },
            },
          },
        },
      },
    },
  },
  apis: [],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
