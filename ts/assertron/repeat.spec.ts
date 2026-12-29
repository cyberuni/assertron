import a, { FailOnOccurrence } from '../index.js'

test('repeat skips the function when times is zero', () => {
	let count = 0
	const result = a.repeat(() => ++count, 0)

	expect(count).toBe(0)
	expect(result).toBeUndefined()
	expectTypeOf(result).toEqualTypeOf<undefined>()
})

test('repeat function n times', () => {
	let count = 0
	a.repeat(() => ++count, 10)

	expect(count).toBe(10)
})

test('repeat async function n times sequentially', async () => {
	let count = 0
	let actual = ''
	const aa = await a.repeat(
		() =>
			new Promise<string>((a) => {
				setTimeout(() => {
					++count
					actual += String(count)
					a(actual)
				}, Math.random() * 10)
			}),
		10,
	)

	expect(actual).toBe('12345678910')
	expect(actual).toBe(aa)
})

test('error is captured as inner error and indicate which call failed', () => {
	let count = 0
	const err = a.throws(
		() =>
			a.repeat(() => {
				if (++count === 5) throw new Error('failed')
			}, 10),
		FailOnOccurrence,
	)

	expect(err.occurrence).toBe(5)
	expect(err.error.message).toBe('failed')
})

test('rejected error is captured as inner error and indicate which call failed', async () => {
	let count = 0
	const err = await a.throws(
		a.repeat(
			() =>
				new Promise<void>((a, r) => {
					setTimeout(() => {
						++count
						if (count === 5) r(new Error('failed'))
						else a()
					}, Math.random() * 10)
				}),
			10,
		),
		FailOnOccurrence,
	)

	expect(err.occurrence).toBe(5)
	expect(err.error.message).toBe('failed')
})

test.each([1, 3])('repeat wraps a rejection on the final call (times = %i)', async (times) => {
	let count = 0
	const error = new Error('failed')
	const err = await a.throws(
		a.repeat(async () => {
			if (++count === times) throw error
		}, times),
		FailOnOccurrence,
	)

	expect(err.occurrence).toBe(times)
	expect(err.error).toBe(error)
})
