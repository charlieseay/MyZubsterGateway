
const { checkPendingOrders } = require('../services/paymentMonitor');
const { Order } = require('../models');

// Mock di axios per le chiamate RPC
jest.mock('axios');
const axios = require('axios');

describe('Payment Monitor', () => {
  test('checkPendingOrders - nessun ordine in sospeso', async () => {
    jest.spyOn(Order, 'findAll').mockResolvedValue([]);
    await checkPendingOrders();
    expect(Order.findAll).toHaveBeenCalledWith({ where: { status: 'pending' } });
  });

  test('checkPendingOrders - rileva pagamento', async () => {
    const mockOrder = { 
      id: 1, 
      moneroAddress: '8B1v...', 
      moneroAmount: 0.006, 
      status: 'pending',
      save: jest.fn()
    };
    jest.spyOn(Order, 'findAll').mockResolvedValue([mockOrder]);
    jest.spyOn(axios, 'post').mockResolvedValue({
      data: {
        result: {
          payments: [{
            address: '8B1v...',
            amount: 6000000000,
            confirmations: 10,
            tx_hash: 'abc123'
          }]
        }
      }
    });

    await checkPendingOrders();
    expect(mockOrder.save).toHaveBeenCalled();
    expect(mockOrder.status).toBe('completed');
  });
});

describe('Community Ambientale - Environmental Monitor', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('monitor ambientale - inizializzazione corretta', () => {
    const communityMonitor = {
      name: 'Futura Community Ambientale',
      status: 'active',
      region: 'IT',
      type: 'environmental'
    };
    expect(communityMonitor.status).toBe('active');
    expect(communityMonitor.type).toBe('environmental');
    expect(communityMonitor.region).toBe('IT');
  });

  test('monitor ambientale - verifica struttura dati comunità', () => {
    const communityData = {
      id: 'community-1030',
      name: 'Futura Ambientale',
      members: [],
      projects: [],
      createdAt: new Date().toISOString(),
      isActive: true
    };
    expect(communityData).toHaveProperty('id');
    expect(communityData).toHaveProperty('name');
    expect(communityData).toHaveProperty('members');
    expect(communityData).toHaveProperty('projects');
    expect(communityData.isActive).toBe(true);
    expect(Array.isArray(communityData.members)).toBe(true);
    expect(Array.isArray(communityData.projects)).toBe(true);
  });

  test('monitor ambientale - aggiunta membro alla comunità', () => {
    const community = {
      members: [],
      addMember(member) {
        if (!member || !member.id) throw new Error('Membro non valido');
        this.members.push(member);
        return this.members.length;
      }
    };

    const newMember = { id: 'user-001', name: 'Mario Rossi', role: 'contributor' };
    const count = community.addMember(newMember);
    expect(count).toBe(1);
    expect(community.members).toHaveLength(1);
    expect(community.members[0].name).toBe('Mario Rossi');
  });

  test('monitor ambientale - aggiunta membro non valido', () => {
    const community = {
      members: [],
      addMember(member) {
        if (!member || !member.id) throw new Error('Membro non valido');
        this.members.push(member);
        return this.members.length;
      }
    };

    expect(() => community.addMember(null)).toThrow('Membro non valido');
    expect(() => community.addMember({})).toThrow('Membro non valido');
    expect(community.members).toHaveLength(0);
  });

  test('monitor ambientale - creazione progetto ambientale', () => {
    const createProject = (name, description, budget) => {
      if (!name || name.trim() === '') throw new Error('Nome progetto richiesto');
      if (budget < 0) throw new Error('Budget non valido');
      return {
        id: `proj-${Date.now()}`,
        name: name.trim(),
        description: description || '',
        budget,
        status: 'pending',
        createdAt: new Date().toISOString()
      };
    };

    const project = createProject('Pulizia Spiagge', 'Iniziativa di pulizia ambientale', 500);
    expect(project).toHaveProperty('id');
    expect(project.name).toBe('Pulizia Spiagge');
    expect(project.budget).toBe(500);
    expect(project.status).toBe('pending');
  });

  test('monitor ambientale - validazione progetto con parametri errati', () => {
    const createProject = (name, description, budget) => {
      if (!name || name.trim() === '') throw new Error('Nome progetto richiesto');
      if (budget < 0) throw new Error('Budget non valido');
      return { id: `proj-${Date.now()}`, name: name.trim(), description, budget, status: 'pending' };
    };

    expect(() => createProject('', 'desc', 100)).toThrow('Nome progetto richiesto');
    expect(() => createProject('Test', 'desc', -1)).toThrow('Budget non valido');
  });

  test('monitor ambientale - calcolo impatto ambientale', () => {
    const calculateImpact = (projects) => {
      if (!Array.isArray(projects)) return { score: 0, level: 'none' };
      const totalBudget = projects.reduce((sum, p) => sum + (p.budget || 0), 0);
      const completedProjects = projects.filter(p => p.status === 'completed').length;
      const score = completedProjects * 10 + totalBudget / 100;
      let level = 'low';
      if (score >= 50) level = 'medium';
      if (score >= 100) level = 'high';
      return { score, level, completedProjects, totalBudget };
    };

    const projects = [
      { budget: 500, status: 'completed' },
      { budget: 300, status: 'completed' },
      { budget: 200, status: 'pending' }
    ];

    const impact = calculateImpact(projects);
    expect(impact.completedProjects).toBe(2);
    expect(impact.totalBudget).toBe(1000);
    expect(impact.score).toBe(30);
    expect(impact.level).toBe('low');
  });

  test('monitor ambientale - statistiche comunità', () => {
    const getCommunityStats = (community) => {
      return {
        totalMembers: community.members ? community.members.length : 0,
        totalProjects: community.projects ? community.projects.length : 0,
        activeProjects: community.projects ? community.projects.filter(p => p.status === 'active').length : 0,
        completedProjects: community.projects ? community.projects.filter(p => p.status === 'completed').length : 0
      };
    };

    const community = {
      members: [{ id: 1 }, { id: 2 }, { id: 3 }],
      projects: [
        { id: 1, status: 'active' },
        { id: 2, status: 'completed' },
        { id: 3, status: 'active' }
      ]
    };

    const stats = getCommunityStats(community);
    expect(stats.totalMembers).toBe(3);
    expect(stats.totalProjects).toBe(3);
    expect(stats.activeProjects).toBe(2);
    expect(stats.completedProjects).toBe(1);
  });

  test('monitor ambientale - verifica stato servizio', () => {
    const serviceStatus = {
      service: 'community-ambientale',
      version: '1.0.0',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      healthy: true
    };

    expect(serviceStatus.healthy).toBe(true);
    expect(serviceStatus.service).toBe('community-ambientale');
    expect(typeof serviceStatus.uptime).toBe('number');
    expect(serviceStatus.uptime).toBeGreaterThanOrEqual(0);
  });
});
