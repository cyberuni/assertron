import type { ErrorConstructor } from '../types.js'

export function isErrorConstructor(validator: any): validator is ErrorConstructor<any> {
	return validator === Error || Object.prototype.isPrototypeOf.call(Error.prototype, validator.prototype)
}
