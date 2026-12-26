---
title: assertron
description: The assertion methods, the satisfies matchers and the errors they throw.
---

`assertron` is an object of assertion methods. It is exported as `assertron`, as `a` and as the default.
A failed assertion throws an [`AssertionError`](#errors).

```ts
import { a, assertron } from 'assertron'

console.log(a === assertron) // => true
```

| Method | Passes when |
| --- | --- |
| [`true`, `false`](#true-and-false) | the value is exactly that boolean |
| [`truthy`, `falsy`](#truthy-and-falsy) | the value is truthy or falsy |
| [`isInstanceof`](#isinstanceof) | `value instanceof Type` |
| [`uuid`](#uuid) | the value is a hyphenated UUID string |
| [`pathEqual`](#pathequal) | two file paths are the same after normalizing |
| [`satisfies`](#satisfies) | the value meets the expectation |
| [`throws`](#throws) | a function throws, or a promise rejects |
| [`rejects`](#rejects) | a promise rejects |
| [`resolves`](#resolves) | a promise resolves |
| [`repeat`](#repeat) | a function succeeds a number of times |

## true and false

```text
true(value: unknown, message?: string): asserts value is true
false(value: unknown, message?: string): asserts value is false
```

Compares with `===`. Returns nothing. `message` replaces the default error message.

```ts
import { assertron } from 'assertron'

assertron.true(true)
assertron.false(false)

console.log(assertron.throws(() => assertron.true(1)).message) // => 'Expected value to equal true, but received 1'
console.log(assertron.throws(() => assertron.false(0, 'not false')).message) // => 'not false'
```

## truthy and falsy

```text
truthy(value: unknown, message?: string): void
falsy(value: any, message?: string): asserts value is false | 0 | '' | null | undefined
```

Returns nothing.

```ts
import { assertron } from 'assertron'

assertron.truthy('yes')
assertron.falsy('')
assertron.falsy(Number.NaN)

console.log(assertron.throws(() => assertron.truthy(0)).message) // => 'Expected value to be truthy, but received 0'
console.log(assertron.throws(() => assertron.falsy('no')).message) // => 'Expected value to be falsy, but received no'
```

The default message of `falsy` converts the value to a string. For a symbol, or an object with no prototype,
that conversion fails, so you get a `TypeError` in place of the `AssertionError`. Pass a `message` to avoid it.

```ts
import { assertron } from 'assertron'

assertron.falsy(Symbol('x')) // => throws TypeError
assertron.falsy(Symbol('x'), 'not falsy') // => throws AssertionError
```

## isInstanceof

```text
isInstanceof<T>(value: unknown, type: T): asserts value is InstanceType<T>
```

Checks `value instanceof type` and narrows the type of `value`. Returns nothing.
A primitive is not an instance of its wrapper class.

```ts
import { assertron } from 'assertron'

const value: unknown = new Date(0)
assertron.isInstanceof(value, Date)

console.log(value.getTime()) // => 0
console.log(assertron.throws(() => assertron.isInstanceof('a', String)).message) // => 'Expected a to be an instance of String'
```

## uuid

```text
uuid(value: unknown): void
```

Passes for a string of 32 hex digits in groups of 8-4-4-4-12, upper or lower case.
It does not check the version or variant digits. Returns nothing.

```ts
import { assertron } from 'assertron'

assertron.uuid('123e4567-e89b-12d3-a456-426614174000')
assertron.uuid('00000000-0000-0000-0000-000000000000')

console.log(assertron.throws(() => assertron.uuid('abc')).message) // => 'Expected abc to be a valid UUID'
console.log(assertron.throws(() => assertron.uuid(1)).message) // => 'Expected 1 to be a string'
```

## pathEqual

```text
pathEqual(actual: string, expected: string): void
```

Compares two paths after normalizing both, using [`path-equal`](https://github.com/unional/path-equal).
`\` becomes `/`, a drive such as `d:` becomes `/d`, and `.` segments, `..` segments and a trailing `/` are resolved.
Returns nothing.

```ts
import { assertron } from 'assertron'

assertron.pathEqual('a/b', 'a\\b')
assertron.pathEqual('d:\\foo', '/d/foo')
assertron.pathEqual('a/c/../b/', './a/b')
```

Letter case matters, the drive letter included. A repeated `/` is not collapsed. `..` is resolved only after
a name made of letters, digits and `_`, so not after a name such as `my-app`.

```ts
import { assertron } from 'assertron'

assertron.pathEqual('D:\\foo', '/d/foo') // => throws AssertionError
assertron.pathEqual('a//b', 'a/b') // => throws AssertionError
assertron.pathEqual('my-app/../c', 'c') // => throws AssertionError
```

## satisfies

```text
satisfies<Actual, Expected extends Actual>(actual: Actual, expected: SatisfyExpectation<Expected>): void
```

Checks `actual` against `expected` with [`satisfier`](https://github.com/unional/satisfier). Returns nothing.
The error message has one line for each mismatch.

| In `expected` | `actual` must |
| --- | --- |
| a primitive, `null` or `undefined` | be identical (`NaN` matches `NaN`) |
| a `RegExp` | be a string that matches |
| a function | make the function return `true` |
| an array | be an array of the same length, matching item by item |
| an object | match each listed property; other properties are ignored |
| a `Date` | be a `Date` of the same time |

```ts
import { assertron } from 'assertron'

assertron.satisfies({ a: 'foo', b: 2 }, { a: /foo/ })
assertron.satisfies([{ id: 1, done: false }], [{ id: 1 }])

const error = assertron.throws(() => assertron.satisfies({ a: 1, b: 2 }, { a: 2, b: 3 }))

console.log(error.message) // => 'Expect a to satisfy 2, but received 1\nExpect b to satisfy 3, but received 2'
console.log(assertron.throws(() => assertron.satisfies([1, 2], [1])).message) // => 'Expect actual[1] to satisfy undefined, but received 2'
```

`SatisfyExpectation<T>` is exported as a type, for writing an expectation on its own:

```ts
import { assertron, type SatisfyExpectation } from 'assertron'

const expected: SatisfyExpectation<{ name: string }> = { name: /^A/ }

assertron.satisfies({ name: 'Ada' }, expected)
```

### Limits of satisfies

- A predicate should return `true` or `false`. A value such as `1` from a predicate on a property throws a
  `TypeError`, and so does an `async` predicate there. An `async` predicate for the whole value always passes.
- Only the string keys of an expected object are compared. An expected `Map` or `Set` has none, so any object
  passes, whatever its entries. Symbol keys are ignored.
- A `RegExp` with the `g` or `y` flag keeps its position between calls, so reusing it can fail.

```ts
import { assertron } from 'assertron'

assertron.satisfies(new Map(), new Map([['a', 1]]))
assertron.satisfies({ a: 1 }, { a: () => 1 as any }) // => throws TypeError
```

## Matchers

These functions are re-exported from `satisfier`. Use them as, or inside, the expectation of `satisfies`.

### Arrays

```text
every(expectation)
some(expectation)
none(expectation)
has(...expectations)
hasAll(...expectations)
startsWith(expectations: any[])
```

Each returns a predicate. It fails when the value is not an array.

| Matcher | Passes when |
| --- | --- |
| `every(x)` | every item matches `x`, or the array is empty |
| `some(x)` | at least one item matches `x` |
| `none(x)` | no item matches `x` |
| `has(x, y)` | items matching `x` then `y` appear in that order, gaps allowed |
| `hasAll(x, y)` | each of `x` and `y` matches some item, in any order |
| `startsWith([x, y])` | the first items match `x` then `y` |

```ts
import { assertron, every, has, hasAll, none, some, startsWith } from 'assertron'

const list = [1, 2, 3]

assertron.satisfies(list, every((x: number) => x > 0))
assertron.satisfies(list, some(2))
assertron.satisfies(list, none(4))
assertron.satisfies(list, has(1, 3))
assertron.satisfies(list, hasAll(3, 1))
assertron.satisfies(list, startsWith([1, 2]))

console.log(assertron.throws(() => assertron.satisfies(list, has(3, 1))).message) // => 'Expect actual to satisfy has(3, 1), but received [1, 2, 3]'
console.log(assertron.throws(() => assertron.satisfies(list, every(1))).message) // => 'Expect actual[1] to satisfy 1, but received 2\nExpect actual[2] to satisfy 1, but received 3'
```

One item can satisfy two expectations of `has` or `hasAll`:

```ts
import { assertron, has, hasAll } from 'assertron'

assertron.satisfies([1], has(1, 1))
assertron.satisfies([1], hasAll(1, 1))
```

### Ranges

```text
isInRange(start: number, end: number)
isInClosedInterval(start: number, end: number)
isInOpenInterval(start: number, end: number)
isInLeftClosedInterval(start: number, end: number)
isInRightClosedInterval(start: number, end: number)
```

Each returns a predicate that compares with `<` and `>`. It does not check that the value is a number,
so `null` counts as `0` and `'2'` as `2`.

| Matcher | Range |
| --- | --- |
| `isInRange`, `isInClosedInterval` | `start <= value <= end` |
| `isInOpenInterval` | `start < value < end` |
| `isInLeftClosedInterval` | `start <= value < end` |
| `isInRightClosedInterval` | `start < value <= end` |

```ts
import {
	assertron,
	isInClosedInterval,
	isInLeftClosedInterval,
	isInOpenInterval,
	isInRange,
	isInRightClosedInterval
} from 'assertron'

assertron.satisfies(3, isInRange(1, 3))
assertron.satisfies(1, isInClosedInterval(1, 3))
assertron.satisfies(2, isInOpenInterval(1, 3))
assertron.satisfies(1, isInLeftClosedInterval(1, 3))
assertron.satisfies(3, isInRightClosedInterval(1, 3))
assertron.satisfies(null, isInRange(0, 3))

console.log(assertron.throws(() => assertron.satisfies(3, isInOpenInterval(1, 3))).message) // => 'Expect actual to satisfy (1...3), but received 3'
```

### isTypeOf and anything

```text
isTypeOf(x: 'number' | 'boolean' | 'string')
anything: unique symbol
```

`isTypeOf` returns a predicate that checks `typeof value === x`.
`anything` matches any value, `undefined` included. Its type is `symbol`, so TypeScript needs a cast
where the value has another type.

```ts
import { anything, assertron, isTypeOf } from 'assertron'

assertron.satisfies({ id: 7 }, { id: isTypeOf('number') })
assertron.satisfies([1, 2], [anything as any, 2])

assertron.satisfies('7', isTypeOf('number')) // => throws AssertionError
```

## throws

```text
throws<E extends Error>(value: PromiseLike<any>, error?): Promise<E>
throws<E extends Error>(value: () => any, error?): E, or Promise<E> if the function returns a promise
```

Passes when the function throws or the promise rejects, and returns what was thrown or the rejection reason.
`error` is an error class or a predicate that receives the value.

The type follows the function's return type. A function typed to return `any`, such as
`() => JSON.parse(text)`, gives `E | Promise<E>`. Give it a block body that returns nothing to get `E`.

```ts
import { assertron } from 'assertron'

class NotFound extends Error {
	id = 7
}

const fromFunction = assertron.throws(() => {
	throw new NotFound()
}, NotFound)
const fromPromise = await assertron.throws(Promise.reject(new NotFound()), NotFound)
const fromAsync = await assertron.throws(() => Promise.reject(new NotFound()), NotFound)

console.log([fromFunction.id, fromPromise.id, fromAsync.id]) // => [ 7, 7, 7 ]

const code = assertron.throws(
	() => {
		throw 'E1'
	},
	(value) => value === 'E1'
)

console.log(code) // => 'E1'
```

It fails when nothing is thrown, when the class or predicate does not accept the value, and when `value`
is neither a function nor a promise.

```ts
import { assertron } from 'assertron'

console.log(assertron.throws(() => assertron.throws(() => 1)).message) // => "Expect function to throw, but it returned '1' instead."
console.log(assertron.throws(() => assertron.throws(() => new Array(-1), TypeError)).name) // => 'AssertionError'

await assertron.throws(Promise.resolve('ok')) // => throws AssertionError
```

:::caution
Passing `Error` itself does not check anything: every thrown value passes, a string or `undefined` included.
`Error` is called as a predicate instead of being checked with `instanceof`. Use `isInstanceof` on the result.
Subclasses such as `TypeError` work as expected.

```ts
import { assertron } from 'assertron'

const thrown = assertron.throws(() => {
	throw 'not an error'
}, Error)

console.log(thrown) // => 'not an error'
assertron.isInstanceof(thrown, Error) // => throws AssertionError
```
:::

A predicate must be synchronous. An `async` predicate returns a promise, which counts as `true`.

## rejects

```text
rejects<R = any>(promise: Promise<any>): Promise<R>
```

Resolves with the rejection reason. It takes a promise, not a function, and does not check the type of the reason.

```ts
import { assertron } from 'assertron'

const reason = await assertron.rejects<Error>(Promise.reject(new Error('boom')))

console.log(reason.message) // => 'boom'

await assertron.rejects(Promise.resolve('ok')) // => throws AssertionError
```

## resolves

```text
resolves(promise: Promise<any>): Promise<void>
```

Passes when the promise resolves. The returned promise carries the resolved value,
but the type says `void`.

```ts
import { assertron } from 'assertron'

const value: unknown = await assertron.resolves(Promise.resolve(42))

console.log(value) // => 42

await assertron.resolves(Promise.reject(new Error('boom'))) // => throws AssertionError
```

## repeat

```text
repeat(fn: () => R, times: number): R
```

Calls `fn` `times` times and returns the last result. When `fn` returns a promise, each call waits for the
one before it. A failed call throws [`FailOnOccurrence`](#errors), which says which call failed.

```ts
import { assertron, FailOnOccurrence } from 'assertron'

let count = 0
console.log(assertron.repeat(() => ++count, 3)) // => 3

let calls = 0
const error = assertron.throws(
	() =>
		assertron.repeat(() => {
			if (++calls === 2) throw new Error('boom')
		}, 3),
	FailOnOccurrence
)

console.log(error.occurrence) // => 2
console.log(error.message) // => "Failed on 2 occurrence: Error('boom')"
```

Two limits:

- When `fn` is asynchronous and only the last call rejects, you get the original error, not `FailOnOccurrence`.
- `times` must be a whole number of at least 1. Otherwise `repeat` never reaches its last call.
  Thousands of calls run out of call stack with a synchronous `fn`.

```ts
import { assertron } from 'assertron'

const fail = async () => Promise.reject(new Error('boom'))

await assertron.repeat(fail, 1) // => throws Error
```

## Errors

```text
class AssertionError extends ModuleError
class FailOnOccurrence extends AssertionError   // occurrence: number, error: any
class InvalidOrder extends AssertionError       // state, method: string, args: any[]
```

`ModuleError` comes from [`iso-error`](https://github.com/cyberuni/iso-error).
`repeat` throws `FailOnOccurrence`, and [`AssertOrder`](/assertron/order/) throws `InvalidOrder`.
Catch `AssertionError` to catch all three.

```ts
import { AssertionError, assertron } from 'assertron'

const error = assertron.throws(() => assertron.true(false), AssertionError)

console.log(error.name) // => 'AssertionError'
console.log(error instanceof Error) // => true
```
