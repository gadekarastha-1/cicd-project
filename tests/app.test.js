const request = require('supertest');
const app = require('../src/server');

describe('Application Health Check', () => {

    test('GET /health should return status UP', async () => {

        const response = await request(app).get('/health');

        expect(response.statusCode).toBe(200);

        expect(response.body).toEqual({
            status: 'UP'
        });

    });

});

describe('Home Page', () => {

    test('GET / should return welcome message', async () => {

        const response = await request(app).get('/');

        expect(response.statusCode).toBe(200);

        expect(response.text).toBe(
            'Welcome to my CI/CD project!'
        );

    });

});