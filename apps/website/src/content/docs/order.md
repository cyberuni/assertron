---
title: AssertOrder
description: Check that code runs in the order you expect.
---

```text
new AssertOrder(plan?: number)
```

An `AssertOrder` holds the current step, starting at `1`. Each call names the step it belongs to.
A call for the wrong step throws `InvalidOrder`. `plan` is the number of the last step you expect.

```ts
import { AssertOrder, InvalidOrder } from 'assertron'

const order = new AssertOrder(2)

order.once(1)
order.once(2)
order.end()

order.once(3) // => throws InvalidOrder
```

| Method | What it does |
| --- | --- |
| [`once`](#once) | assert the step, then move on |
| [`exactly`](#exactly) | assert the step a number of times |
| [`atLeastOnce`](#atleastonce) | assert the step, repeats allowed |
| [`any`](#any) | accept any of several steps |
| [`is`, `not`, `currentStep`](#is-not-and-currentstep) | check without moving |
| [`move`, `jump`](#move-and-jump) | change the step |
| [`on`, `onAny`, `wait`](#on-onany-and-wait) | react when a step completes |
| [`end`](#end) | assert the plan was met |

## once

```text
once(step: number): void
```

Passes when `step` is the current step, then moves to the next one.

```ts
import { AssertOrder } from 'assertron'

const order = new AssertOrder()

order.once(1)
console.log(order.currentStep) // => 2
order.once(1) // => throws InvalidOrder
```

The order of asynchronous work is where this helps:

```ts
import { AssertOrder } from 'assertron'

const order = new AssertOrder(3)

order.once(1)
const later = Promise.resolve().then(() => order.once(3))
order.once(2)
await later

order.end()
console.log(order.currentStep) // => 4
```

## exactly

```text
exactly(step: number, times: number): number
```

Call it `times` times for the same step. It returns the count so far and moves on at the last one.
`times` must be at least 1.

```ts
import { AssertOrder } from 'assertron'

const order = new AssertOrder()

console.log(order.exactly(1, 2)) // => 1
console.log(order.exactly(1, 2)) // => 2
console.log(order.currentStep) // => 2
order.exactly(1, 2) // => throws InvalidOrder
```

:::caution
Use `exactly` for one step only on each `AssertOrder`. The first `times` is remembered:
a later `exactly` or `atLeastOnce` still moves on when its count reaches that number.

```ts
import { AssertOrder } from 'assertron'

const order = new AssertOrder()

order.exactly(1, 2)
order.exactly(1, 2)
order.exactly(2, 3)
order.exactly(2, 3)

console.log(order.currentStep) // => 3
```
:::

## atLeastOnce

```text
atLeastOnce(step: number): number
```

The first call moves past `step`. You can call it again for the same step until another call moves the order on.
It returns the count so far. It ignores `plan`.

```ts
import { AssertOrder } from 'assertron'

const order = new AssertOrder()

console.log(order.atLeastOnce(1)) // => 1
console.log(order.atLeastOnce(1)) // => 2
order.once(2)
order.atLeastOnce(1) // => throws InvalidOrder
```

## any

```text
any(steps: number[], handler?: (step: number) => void): number
```

Passes when the current step is in `steps`, moves on, and returns the step it matched.
`handler`, if given, runs with that step. `any` ignores `plan`.

```ts
import { AssertOrder } from 'assertron'

const order = new AssertOrder()
const seen: number[] = []

console.log(order.any([1, 3], (step) => seen.push(step))) // => 1
console.log(order.any([2, 4])) // => 2
console.log(seen) // => [ 1 ]
order.any([1, 2]) // => throws InvalidOrder
```

## is, not and currentStep

```text
is(step: number): void
not(step: number): void
get currentStep(): number
```

`is` passes when `step` is the current step and within `plan`. `not` passes when `step` is not the current step.
Neither moves the order.

```ts
import { AssertOrder } from 'assertron'

const order = new AssertOrder()

order.is(1)
order.not(2)
console.log(order.currentStep) // => 1
order.is(2) // => throws InvalidOrder
order.not(1) // => throws InvalidOrder
```

## move and jump

```text
move(): void
jump(step: number): void
```

`move` goes to the next step. `jump` sets the current step. Neither checks anything.

```ts
import { AssertOrder } from 'assertron'

const order = new AssertOrder()

order.move()
console.log(order.currentStep) // => 2
order.jump(0)
order.once(0)
console.log(order.currentStep) // => 1
```

## on, onAny and wait

```text
on(step: number, assert: (step: number) => void): void
onAny(steps: number[], ...asserts: Array<(step: number) => unknown>): void
wait(step: number): Promise<void>
wait(step: number, callback: () => void): void
```

These run when the order **leaves** a step, so after the call for that step passes, not before it.
`move` and passing calls trigger them; `jump` does not.

```ts
import { AssertOrder } from 'assertron'

const order = new AssertOrder()
const log: string[] = []

order.on(1, (step) => log.push(`step ${step} done, now at ${order.currentStep}`))
order.once(1)

console.log(log) // => [ 'step 1 done, now at 2' ]
```

`onAny` runs every function in `asserts` for each of the `steps`. It passes if one of them does not throw.
If all throw, the call that completed the step throws the first error.

```ts
import { AssertOrder } from 'assertron'

const order = new AssertOrder()

order.onAny(
	[1],
	() => {
		throw new Error('first')
	},
	() => {}
)
order.once(1)

order.onAny([2], () => {
	throw new Error('failed')
})
order.once(2) // => throws Error
```

`wait` without a callback returns a promise that resolves after the step completes:

```ts
import { AssertOrder } from 'assertron'

const order = new AssertOrder()
const done = order.wait(1)

setTimeout(() => order.once(1), 10)
await done

console.log(order.currentStep) // => 2
```

Each step holds one listener. A second `on`, `onAny` or `wait` for the same step replaces the first,
and a replaced `wait` promise never resolves.

## end

```text
end(): number
end(timeout: number): Promise<number>
```

With a `plan`, `end` throws if a planned step is still missing. It returns `undefined` when the plan is met,
although the type says `number`.

```ts
import { AssertOrder } from 'assertron'

const order = new AssertOrder(2)
order.once(1)

order.end() // => throws InvalidOrder
```

`end(timeout)` waits that many milliseconds, then does the same check.

```ts
import { AssertOrder } from 'assertron'

const order = new AssertOrder(1)
setTimeout(() => order.once(1), 1)

console.log(await order.end(20)) // => undefined
```

Without a `plan`, `end` closes the order, so a later `once`, `exactly` or `is` throws.
`any` and `atLeastOnce` still pass.
It returns the milliseconds since the **newest** `AssertOrder` in the process was created,
which is this one only if you created no other after it.

```ts
import { AssertOrder } from 'assertron'

const order = new AssertOrder()
order.once(1)

console.log(typeof order.end()) // => 'number'
order.once(2) // => throws InvalidOrder
```

Two cases to know:

- `end(0)` does not wait. It returns at once, not a promise.
- `end` on `new AssertOrder(0)` throws, even though no step was planned.

```ts
import { AssertOrder } from 'assertron'

new AssertOrder(0).end() // => throws InvalidOrder
```
