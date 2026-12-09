import { ArgumentsHost, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { HttpExceptionFilter } from './http-exception.filter';

function mockHost(url = '/api/demo') {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const response = { status };
  const request = { method: 'GET', url };
  const host = {
    switchToHttp: () => ({
      getResponse: () => response,
      getRequest: () => request,
    }),
  } as unknown as ArgumentsHost;
  return { host, status, json };
}

describe('HttpExceptionFilter', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('TU-56 responde el cuerpo de un HttpException 404 sin log de error', () => {
    const filter = new HttpExceptionFilter();
    const { host, status, json } = mockHost();
    const errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();

    filter.catch(new HttpException('No encontrado', HttpStatus.NOT_FOUND), host);

    expect(status).toHaveBeenCalledWith(404);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 404,
        path: '/api/demo',
        message: 'No encontrado',
      }),
    );
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('TU-57 loguea errores no controlados como 500', () => {
    const filter = new HttpExceptionFilter();
    const { host, status, json } = mockHost('/api/boom');
    const errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();

    filter.catch(new Error('falló algo'), host);

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 500,
        path: '/api/boom',
        message: 'falló algo',
      }),
    );
    expect(errorSpy).toHaveBeenCalled();
  });
});