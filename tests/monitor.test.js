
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

describe('Community Ambientale - Environmental Community Checks', () => {
  test('verifica stato community ambientale - struttura dati corretta', () => {
    const communityData = {
      name: 'Futura Community Ambientale',
      type: 'environmental',
      status: 'active',
      members: [],
      initiatives: []
    };
    expect(communityData).toHaveProperty('name');
    expect(communityData).toHaveProperty('type', 'environmental');
    expect(communityData).toHaveProperty('status', 'active');
    expect(Array.isArray(communityData.members)).toBe(true);
    expect(Array.isArray(communityData.initiatives)).toBe(true);
  });

  test('verifica iniziativa ambientale - campi obbligatori', () => {
    const initiative = {
      id: 'init-001',
      title: 'Riduzione emissioni CO2',
      description: 'Iniziativa per ridurre le emissioni di CO2 nella comunità',
      category: 'carbon_reduction',
      startDate: new Date().toISOString(),
      status: 'active',
      participants: [],
      targetMetric: 100,
      currentMetric: 0
    };
    expect(initiative).toHaveProperty('id');
    expect(initiative).toHaveProperty('title');
    expect(initiative).toHaveProperty('category', 'carbon_reduction');
    expect(initiative).toHaveProperty('status', 'active');
    expect(initiative.targetMetric).toBeGreaterThan(0);
    expect(initiative.currentMetric).toBeGreaterThanOrEqual(0);
  });

  test('calcolo progresso iniziativa ambientale', () => {
    const calculateProgress = (current, target) => {
      if (target <= 0) return 0;
      return Math.min(100, Math.round((current / target) * 100));
    };

    expect(calculateProgress(50, 100)).toBe(50);
    expect(calculateProgress(100, 100)).toBe(100);
    expect(calculateProgress(150, 100)).toBe(100);
    expect(calculateProgress(0, 100)).toBe(0);
    expect(calculateProgress(0, 0)).toBe(0);
  });

  test('validazione categoria ambientale', () => {
    const validCategories = [
      'carbon_reduction',
      'renewable_energy',
      'waste_management',
      'biodiversity',
      'water_conservation',
      'sustainable_transport'
    ];

    const isValidCategory = (category) => validCategories.includes(category);

    expect(isValidCategory('carbon_reduction')).toBe(true);
    expect(isValidCategory('renewable_energy')).toBe(true);
    expect(isValidCategory('waste_management')).toBe(true);
    expect(isValidCategory('invalid_category')).toBe(false);
    expect(isValidCategory('')).toBe(false);
  });

  test('aggregazione metriche ambientali community', () => {
    const initiatives = [
      { category: 'carbon_reduction', currentMetric: 30, targetMetric: 100 },
      { category: 'renewable_energy', currentMetric: 60, targetMetric: 200 },
      { category: 'waste_management', currentMetric: 15, targetMetric: 50 }
    ];

    const aggregateMetrics = (initiatives) => {
      return initiatives.reduce((acc, init) => {
        acc.totalCurrent += init.currentMetric;
        acc.totalTarget += init.targetMetric;
        acc.count += 1;
        return acc;
      }, { totalCurrent: 0, totalTarget: 0, count: 0 });
    };

    const metrics = aggregateMetrics(initiatives);
    expect(metrics.totalCurrent).toBe(105);
    expect(metrics.totalTarget).toBe(350);
    expect(metrics.count).toBe(3);
  });

  test('notifica completamento iniziativa ambientale', () => {
    const checkInitiativeCompletion = (initiative) => {
      if (!initiative || initiative.targetMetric <= 0) return false;
      return initiative.currentMetric >= initiative.targetMetric;
    };

    expect(checkInitiativeCompletion({ currentMetric: 100, targetMetric: 100 })).toBe(true);
    expect(checkInitiativeCompletion({ currentMetric: 50, targetMetric: 100 })).toBe(false);
    expect(checkInitiativeCompletion({ currentMetric: 150, targetMetric: 100 })).toBe(true);
    expect(checkInitiativeCompletion(null)).toBe(false);
    expect(checkInitiativeCompletion({ currentMetric: 10, targetMetric: 0 })).toBe(false);
  });

  test('formato report ambientale community', () => {
    const generateReport = (communityName, initiatives) => {
      const completed = initiatives.filter(i => i.currentMetric >= i.targetMetric);
      const inProgress = initiatives.filter(i => i.currentMetric < i.targetMetric);
      return {
        community: communityName,
        generatedAt: expect.any(String),
        summary: {
          total: initiatives.length,
          completed: completed.length,
          inProgress: inProgress.length
        }
      };
    };

    const initiatives = [
      { currentMetric: 100, targetMetric: 100 },
      { currentMetric: 50, targetMetric: 100 },
      { currentMetric: 200, targetMetric: 150 }
    ];

    const report = generateReport('Futura', initiatives);
    expect(report.community).toBe('Futura');
    expect(report.summary.total).toBe(3);
    expect(report.summary.completed).toBe(2);
    expect(report.summary.inProgress).toBe(1);
  });
});
