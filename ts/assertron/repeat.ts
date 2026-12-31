import isPromise from 'is-promise'
import { FailOnOccurrence } from '../errors.js'

/**
 * Repeat the specified function n times and return the last result.
 * With zero repetitions, return undefined without calling the function.
 * If the result is a promise, it will run the function sequentially.
 */
export function repeat<R>(fn: () => R, times: 0): undefined
export function repeat<R>(
	fn: () => R | (() => Promise<R>),
	times: number,
): ReturnType<typeof fn> extends Promise<R> ? Promise<R> : R
export function repeat<R>(fn: () => R, times: number): R | undefined {
	if (times === 0) return undefined
	return repeatRecur(fn, 1, times)
}

function repeatRecur<R>(fn: () => R, i: number, times: number): R {
	try {
		const result = fn()

		if (isPromise(result)) {
			return result.then(
				(value) => (i === times ? value : repeatRecur(fn, i + 1, times)),
				(e) => {
					throw new FailOnOccurrence(i, e, { ssf: repeat })
				},
			) as R
		}
		return i === times ? result : repeatRecur(fn, i + 1, times)
	} catch (e) {
		if (e instanceof FailOnOccurrence) throw e
		throw new FailOnOccurrence(i, e, { ssf: repeat })
	}
}
