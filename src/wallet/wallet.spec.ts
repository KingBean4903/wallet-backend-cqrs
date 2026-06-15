import { withRetry } from './libs/retry'

class CustomError extends Error {
  status: number;
  constructor(message, code) { 
      super(message)
      this.name = 'CustomError'
      this.status = code;
  }
}
describe('withRetry', () => {


  it('should run 5 times then fail', async () => {
    
    /*withRetry(async () => {
      const err = new CustomError(`Network Error`, 500);
      throw err;
    }, {
          baseMs: 500,
          deadlineMs: 10_000,
    })
  })*/

  expect(await withRetry(async () => {
      const err = new CustomError(`Network Error`, 500);
      throw err;
          }, {
                baseMs: 500,
                deadlineMs: 10_000,
          })
      ).toHaveBeenCalledTimes(5)
  })

  it('should run 1 time and succeed', async () => {
    
    /*withRetry(async () => {
      const err = new CustomError(`Network Error`, 500);
      throw err;
    }, {
          baseMs: 500,
          deadlineMs: 10_000,
    })
  })*/

  expect(withRetry(async () => {
          return Promise.resolve(`Success`)
               }, {
                baseMs: 500,
                deadlineMs: 10_000,
          })
      ).resolves.toBe('Success')
  })

})
