import { $n as SafeSubscriber, $t as not, An as popNumber, Bn as AsyncAction, Cn as from, Dn as observeOn, En as subscribeOn, Jn as createOperatorSubscriber, Mn as popScheduler, Nn as isScheduler, On as innerFrom, Pn as EMPTY, Qt as filter, Rn as AsyncScheduler, Tn as scheduleIterable, Vn as AsyncSubject, Wn as Subject, Yn as Observable, Zn as identity, ar as isFunction, dn as mapOneOrManyArgs, jn as popResultSelector, kn as isArrayLike, ln as createObject, on as mergeAll, rr as Subscription, sn as mergeMap, tr as noop, un as argsArgArrayOrObject, vn as EmptyError } from "./zipWith-D617aW5W.js";
// node_modules/rxjs/dist/esm/internal/scheduler/performanceTimestampProvider.js
var performanceTimestampProvider = {
	now() {
		return (performanceTimestampProvider.delegate || performance).now();
	},
	delegate: void 0
};
// node_modules/rxjs/dist/esm/internal/scheduler/animationFrameProvider.js
var animationFrameProvider = {
	schedule(callback) {
		let request = requestAnimationFrame;
		let cancel = cancelAnimationFrame;
		const { delegate } = animationFrameProvider;
		if (delegate) {
			request = delegate.requestAnimationFrame;
			cancel = delegate.cancelAnimationFrame;
		}
		const handle = request((timestamp) => {
			cancel = void 0;
			callback(timestamp);
		});
		return new Subscription(() => cancel === null || cancel === void 0 ? void 0 : cancel(handle));
	},
	requestAnimationFrame(...args) {
		const { delegate } = animationFrameProvider;
		return ((delegate === null || delegate === void 0 ? void 0 : delegate.requestAnimationFrame) || requestAnimationFrame)(...args);
	},
	cancelAnimationFrame(...args) {
		const { delegate } = animationFrameProvider;
		return ((delegate === null || delegate === void 0 ? void 0 : delegate.cancelAnimationFrame) || cancelAnimationFrame)(...args);
	},
	delegate: void 0
};
// node_modules/rxjs/dist/esm/internal/observable/dom/animationFrames.js
function animationFrames(timestampProvider) {
	return timestampProvider ? animationFramesFactory(timestampProvider) : DEFAULT_ANIMATION_FRAMES;
}
function animationFramesFactory(timestampProvider) {
	return new Observable((subscriber) => {
		const provider = timestampProvider || performanceTimestampProvider;
		const start = provider.now();
		let id = 0;
		const run = () => {
			if (!subscriber.closed) id = animationFrameProvider.requestAnimationFrame((timestamp) => {
				id = 0;
				const now = provider.now();
				subscriber.next({
					timestamp: timestampProvider ? now : timestamp,
					elapsed: now - start
				});
				run();
			});
		};
		run();
		return () => {
			if (id) animationFrameProvider.cancelAnimationFrame(id);
		};
	});
}
var DEFAULT_ANIMATION_FRAMES = animationFramesFactory();
// node_modules/rxjs/dist/esm/internal/util/Immediate.js
var nextHandle = 1;
var resolved;
var activeHandles = {};
function findAndClearHandle(handle) {
	if (handle in activeHandles) {
		delete activeHandles[handle];
		return true;
	}
	return false;
}
// node_modules/rxjs/dist/esm/internal/scheduler/immediateProvider.js
var { setImmediate, clearImmediate } = {
	setImmediate(cb) {
		const handle = nextHandle++;
		activeHandles[handle] = true;
		if (!resolved) resolved = Promise.resolve();
		resolved.then(() => findAndClearHandle(handle) && cb());
		return handle;
	},
	clearImmediate(handle) {
		findAndClearHandle(handle);
	}
};
var immediateProvider = {
	setImmediate(...args) {
		const { delegate } = immediateProvider;
		return ((delegate === null || delegate === void 0 ? void 0 : delegate.setImmediate) || setImmediate)(...args);
	},
	clearImmediate(handle) {
		const { delegate } = immediateProvider;
		return ((delegate === null || delegate === void 0 ? void 0 : delegate.clearImmediate) || clearImmediate)(handle);
	},
	delegate: void 0
};
// node_modules/rxjs/dist/esm/internal/scheduler/AsapAction.js
var AsapAction = class extends AsyncAction {
	constructor(scheduler, work) {
		super(scheduler, work);
		this.scheduler = scheduler;
		this.work = work;
	}
	requestAsyncId(scheduler, id, delay = 0) {
		if (delay !== null && delay > 0) return super.requestAsyncId(scheduler, id, delay);
		scheduler.actions.push(this);
		return scheduler._scheduled || (scheduler._scheduled = immediateProvider.setImmediate(scheduler.flush.bind(scheduler, void 0)));
	}
	recycleAsyncId(scheduler, id, delay = 0) {
		var _a;
		if (delay != null ? delay > 0 : this.delay > 0) return super.recycleAsyncId(scheduler, id, delay);
		const { actions } = scheduler;
		if (id != null && ((_a = actions[actions.length - 1]) === null || _a === void 0 ? void 0 : _a.id) !== id) {
			immediateProvider.clearImmediate(id);
			if (scheduler._scheduled === id) scheduler._scheduled = void 0;
		}
	}
};
// node_modules/rxjs/dist/esm/internal/scheduler/AsapScheduler.js
var AsapScheduler = class extends AsyncScheduler {
	flush(action) {
		this._active = true;
		const flushId = this._scheduled;
		this._scheduled = void 0;
		const { actions } = this;
		let error;
		action = action || actions.shift();
		do
			if (error = action.execute(action.state, action.delay)) break;
		while ((action = actions[0]) && action.id === flushId && actions.shift());
		this._active = false;
		if (error) {
			while ((action = actions[0]) && action.id === flushId && actions.shift()) action.unsubscribe();
			throw error;
		}
	}
};
// node_modules/rxjs/dist/esm/internal/scheduler/asap.js
var asapScheduler = new AsapScheduler(AsapAction);
var asap = asapScheduler;
// node_modules/rxjs/dist/esm/internal/scheduler/QueueAction.js
var QueueAction = class extends AsyncAction {
	constructor(scheduler, work) {
		super(scheduler, work);
		this.scheduler = scheduler;
		this.work = work;
	}
	schedule(state, delay = 0) {
		if (delay > 0) return super.schedule(state, delay);
		this.delay = delay;
		this.state = state;
		this.scheduler.flush(this);
		return this;
	}
	execute(state, delay) {
		return delay > 0 || this.closed ? super.execute(state, delay) : this._execute(state, delay);
	}
	requestAsyncId(scheduler, id, delay = 0) {
		if (delay != null && delay > 0 || delay == null && this.delay > 0) return super.requestAsyncId(scheduler, id, delay);
		scheduler.flush(this);
		return 0;
	}
};
// node_modules/rxjs/dist/esm/internal/scheduler/QueueScheduler.js
var QueueScheduler = class extends AsyncScheduler {};
// node_modules/rxjs/dist/esm/internal/scheduler/queue.js
var queueScheduler = new QueueScheduler(QueueAction);
var queue = queueScheduler;
// node_modules/rxjs/dist/esm/internal/scheduler/AnimationFrameAction.js
var AnimationFrameAction = class extends AsyncAction {
	constructor(scheduler, work) {
		super(scheduler, work);
		this.scheduler = scheduler;
		this.work = work;
	}
	requestAsyncId(scheduler, id, delay = 0) {
		if (delay !== null && delay > 0) return super.requestAsyncId(scheduler, id, delay);
		scheduler.actions.push(this);
		return scheduler._scheduled || (scheduler._scheduled = animationFrameProvider.requestAnimationFrame(() => scheduler.flush(void 0)));
	}
	recycleAsyncId(scheduler, id, delay = 0) {
		var _a;
		if (delay != null ? delay > 0 : this.delay > 0) return super.recycleAsyncId(scheduler, id, delay);
		const { actions } = scheduler;
		if (id != null && id === scheduler._scheduled && ((_a = actions[actions.length - 1]) === null || _a === void 0 ? void 0 : _a.id) !== id) {
			animationFrameProvider.cancelAnimationFrame(id);
			scheduler._scheduled = void 0;
		}
	}
};
// node_modules/rxjs/dist/esm/internal/scheduler/AnimationFrameScheduler.js
var AnimationFrameScheduler = class extends AsyncScheduler {
	flush(action) {
		this._active = true;
		let flushId;
		if (action) flushId = action.id;
		else {
			flushId = this._scheduled;
			this._scheduled = void 0;
		}
		const { actions } = this;
		let error;
		action = action || actions.shift();
		do
			if (error = action.execute(action.state, action.delay)) break;
		while ((action = actions[0]) && action.id === flushId && actions.shift());
		this._active = false;
		if (error) {
			while ((action = actions[0]) && action.id === flushId && actions.shift()) action.unsubscribe();
			throw error;
		}
	}
};
// node_modules/rxjs/dist/esm/internal/scheduler/animationFrame.js
var animationFrameScheduler = new AnimationFrameScheduler(AnimationFrameAction);
var animationFrame = animationFrameScheduler;
// node_modules/rxjs/dist/esm/internal/scheduler/VirtualTimeScheduler.js
var VirtualTimeScheduler = class extends AsyncScheduler {
	constructor(schedulerActionCtor = VirtualAction, maxFrames = Infinity) {
		super(schedulerActionCtor, () => this.frame);
		this.maxFrames = maxFrames;
		this.frame = 0;
		this.index = -1;
	}
	flush() {
		const { actions, maxFrames } = this;
		let error;
		let action;
		while ((action = actions[0]) && action.delay <= maxFrames) {
			actions.shift();
			this.frame = action.delay;
			if (error = action.execute(action.state, action.delay)) break;
		}
		if (error) {
			while (action = actions.shift()) action.unsubscribe();
			throw error;
		}
	}
};
VirtualTimeScheduler.frameTimeFactor = 10;
var VirtualAction = class VirtualAction extends AsyncAction {
	constructor(scheduler, work, index = scheduler.index += 1) {
		super(scheduler, work);
		this.scheduler = scheduler;
		this.work = work;
		this.index = index;
		this.active = true;
		this.index = scheduler.index = index;
	}
	schedule(state, delay = 0) {
		if (Number.isFinite(delay)) {
			if (!this.id) return super.schedule(state, delay);
			this.active = false;
			const action = new VirtualAction(this.scheduler, this.work);
			this.add(action);
			return action.schedule(state, delay);
		} else return Subscription.EMPTY;
	}
	requestAsyncId(scheduler, id, delay = 0) {
		this.delay = scheduler.frame + delay;
		const { actions } = scheduler;
		actions.push(this);
		actions.sort(VirtualAction.sortActions);
		return 1;
	}
	recycleAsyncId(scheduler, id, delay = 0) {}
	_execute(state, delay) {
		if (this.active === true) return super._execute(state, delay);
	}
	static sortActions(a, b) {
		if (a.delay === b.delay) {
			if (a.index === b.index) return 0;
			else if (a.index > b.index) return 1;
			else return -1;
		} else if (a.delay > b.delay) return 1;
		else return -1;
	}
};
// node_modules/rxjs/dist/esm/internal/util/isObservable.js
function isObservable(obj) {
	return !!obj && (obj instanceof Observable || isFunction(obj.lift) && isFunction(obj.subscribe));
}
// node_modules/rxjs/dist/esm/internal/lastValueFrom.js
function lastValueFrom(source, config) {
	const hasConfig = typeof config === "object";
	return new Promise((resolve, reject) => {
		let _hasValue = false;
		let _value;
		source.subscribe({
			next: (value) => {
				_value = value;
				_hasValue = true;
			},
			error: reject,
			complete: () => {
				if (_hasValue) resolve(_value);
				else if (hasConfig) resolve(config.defaultValue);
				else reject(new EmptyError());
			}
		});
	});
}
// node_modules/rxjs/dist/esm/internal/firstValueFrom.js
function firstValueFrom(source, config) {
	const hasConfig = typeof config === "object";
	return new Promise((resolve, reject) => {
		const subscriber = new SafeSubscriber({
			next: (value) => {
				resolve(value);
				subscriber.unsubscribe();
			},
			error: reject,
			complete: () => {
				if (hasConfig) resolve(config.defaultValue);
				else reject(new EmptyError());
			}
		});
		source.subscribe(subscriber);
	});
}
// node_modules/rxjs/dist/esm/internal/observable/bindCallbackInternals.js
function bindCallbackInternals(isNodeStyle, callbackFunc, resultSelector, scheduler) {
	if (resultSelector) {
		if (isScheduler(resultSelector)) scheduler = resultSelector;
		else return function(...args) {
			return bindCallbackInternals(isNodeStyle, callbackFunc, scheduler).apply(this, args).pipe(mapOneOrManyArgs(resultSelector));
		};
	}
	if (scheduler) return function(...args) {
		return bindCallbackInternals(isNodeStyle, callbackFunc).apply(this, args).pipe(subscribeOn(scheduler), observeOn(scheduler));
	};
	return function(...args) {
		const subject = new AsyncSubject();
		let uninitialized = true;
		return new Observable((subscriber) => {
			const subs = subject.subscribe(subscriber);
			if (uninitialized) {
				uninitialized = false;
				let isAsync = false;
				let isComplete = false;
				callbackFunc.apply(this, [...args, (...results) => {
					if (isNodeStyle) {
						const err = results.shift();
						if (err != null) {
							subject.error(err);
							return;
						}
					}
					subject.next(1 < results.length ? results : results[0]);
					isComplete = true;
					if (isAsync) subject.complete();
				}]);
				if (isComplete) subject.complete();
				isAsync = true;
			}
			return subs;
		});
	};
}
// node_modules/rxjs/dist/esm/internal/observable/bindCallback.js
function bindCallback(callbackFunc, resultSelector, scheduler) {
	return bindCallbackInternals(false, callbackFunc, resultSelector, scheduler);
}
// node_modules/rxjs/dist/esm/internal/observable/bindNodeCallback.js
function bindNodeCallback(callbackFunc, resultSelector, scheduler) {
	return bindCallbackInternals(true, callbackFunc, resultSelector, scheduler);
}
// node_modules/rxjs/dist/esm/internal/observable/defer.js
function defer(observableFactory) {
	return new Observable((subscriber) => {
		innerFrom(observableFactory()).subscribe(subscriber);
	});
}
// node_modules/rxjs/dist/esm/internal/observable/connectable.js
var DEFAULT_CONFIG = {
	connector: () => new Subject(),
	resetOnDisconnect: true
};
function connectable(source, config = DEFAULT_CONFIG) {
	let connection = null;
	const { connector, resetOnDisconnect = true } = config;
	let subject = connector();
	const result = new Observable((subscriber) => {
		return subject.subscribe(subscriber);
	});
	result.connect = () => {
		if (!connection || connection.closed) {
			connection = defer(() => source).subscribe(subject);
			if (resetOnDisconnect) connection.add(() => subject = connector());
		}
		return connection;
	};
	return result;
}
// node_modules/rxjs/dist/esm/internal/observable/forkJoin.js
function forkJoin(...args) {
	const resultSelector = popResultSelector(args);
	const { args: sources, keys } = argsArgArrayOrObject(args);
	const result = new Observable((subscriber) => {
		const { length } = sources;
		if (!length) {
			subscriber.complete();
			return;
		}
		const values = new Array(length);
		let remainingCompletions = length;
		let remainingEmissions = length;
		for (let sourceIndex = 0; sourceIndex < length; sourceIndex++) {
			let hasValue = false;
			innerFrom(sources[sourceIndex]).subscribe(createOperatorSubscriber(subscriber, (value) => {
				if (!hasValue) {
					hasValue = true;
					remainingEmissions--;
				}
				values[sourceIndex] = value;
			}, () => remainingCompletions--, void 0, () => {
				if (!remainingCompletions || !hasValue) {
					if (!remainingEmissions) subscriber.next(keys ? createObject(keys, values) : values);
					subscriber.complete();
				}
			}));
		}
	});
	return resultSelector ? result.pipe(mapOneOrManyArgs(resultSelector)) : result;
}
// node_modules/rxjs/dist/esm/internal/observable/fromEvent.js
var nodeEventEmitterMethods = ["addListener", "removeListener"];
var eventTargetMethods = ["addEventListener", "removeEventListener"];
var jqueryMethods = ["on", "off"];
function fromEvent(target, eventName, options, resultSelector) {
	if (isFunction(options)) {
		resultSelector = options;
		options = void 0;
	}
	if (resultSelector) return fromEvent(target, eventName, options).pipe(mapOneOrManyArgs(resultSelector));
	const [add, remove] = isEventTarget(target) ? eventTargetMethods.map((methodName) => (handler) => target[methodName](eventName, handler, options)) : isNodeStyleEventEmitter(target) ? nodeEventEmitterMethods.map(toCommonHandlerRegistry(target, eventName)) : isJQueryStyleEventEmitter(target) ? jqueryMethods.map(toCommonHandlerRegistry(target, eventName)) : [];
	if (!add) {
		if (isArrayLike(target)) return mergeMap((subTarget) => fromEvent(subTarget, eventName, options))(innerFrom(target));
	}
	if (!add) throw new TypeError("Invalid event target");
	return new Observable((subscriber) => {
		const handler = (...args) => subscriber.next(1 < args.length ? args : args[0]);
		add(handler);
		return () => remove(handler);
	});
}
function toCommonHandlerRegistry(target, eventName) {
	return (methodName) => (handler) => target[methodName](eventName, handler);
}
function isNodeStyleEventEmitter(target) {
	return isFunction(target.addListener) && isFunction(target.removeListener);
}
function isJQueryStyleEventEmitter(target) {
	return isFunction(target.on) && isFunction(target.off);
}
function isEventTarget(target) {
	return isFunction(target.addEventListener) && isFunction(target.removeEventListener);
}
// node_modules/rxjs/dist/esm/internal/observable/fromEventPattern.js
function fromEventPattern(addHandler, removeHandler, resultSelector) {
	if (resultSelector) return fromEventPattern(addHandler, removeHandler).pipe(mapOneOrManyArgs(resultSelector));
	return new Observable((subscriber) => {
		const handler = (...e) => subscriber.next(e.length === 1 ? e[0] : e);
		const retValue = addHandler(handler);
		return isFunction(removeHandler) ? () => removeHandler(handler, retValue) : void 0;
	});
}
// node_modules/rxjs/dist/esm/internal/observable/generate.js
function generate(initialStateOrOptions, condition, iterate, resultSelectorOrScheduler, scheduler) {
	let resultSelector;
	let initialState;
	if (arguments.length === 1) ({initialState, condition, iterate, resultSelector = identity, scheduler} = initialStateOrOptions);
	else {
		initialState = initialStateOrOptions;
		if (!resultSelectorOrScheduler || isScheduler(resultSelectorOrScheduler)) {
			resultSelector = identity;
			scheduler = resultSelectorOrScheduler;
		} else resultSelector = resultSelectorOrScheduler;
	}
	function* gen() {
		for (let state = initialState; !condition || condition(state); state = iterate(state)) yield resultSelector(state);
	}
	return defer(scheduler ? () => scheduleIterable(gen(), scheduler) : gen);
}
// node_modules/rxjs/dist/esm/internal/observable/iif.js
function iif(condition, trueResult, falseResult) {
	return defer(() => condition() ? trueResult : falseResult);
}
// node_modules/rxjs/dist/esm/internal/observable/merge.js
function merge(...args) {
	const scheduler = popScheduler(args);
	const concurrent = popNumber(args, Infinity);
	const sources = args;
	return !sources.length ? EMPTY : sources.length === 1 ? innerFrom(sources[0]) : mergeAll(concurrent)(from(sources, scheduler));
}
// node_modules/rxjs/dist/esm/internal/observable/never.js
var NEVER = new Observable(noop);
function never() {
	return NEVER;
}
// node_modules/rxjs/dist/esm/internal/observable/pairs.js
function pairs(obj, scheduler) {
	return from(Object.entries(obj), scheduler);
}
// node_modules/rxjs/dist/esm/internal/observable/partition.js
function partition(source, predicate, thisArg) {
	return [filter(predicate, thisArg)(innerFrom(source)), filter(not(predicate, thisArg))(innerFrom(source))];
}
// node_modules/rxjs/dist/esm/internal/observable/range.js
function range(start, count, scheduler) {
	if (count == null) {
		count = start;
		start = 0;
	}
	if (count <= 0) return EMPTY;
	const end = count + start;
	return new Observable(scheduler ? (subscriber) => {
		let n = start;
		return scheduler.schedule(function() {
			if (n < end) {
				subscriber.next(n++);
				this.schedule();
			} else subscriber.complete();
		});
	} : (subscriber) => {
		let n = start;
		while (n < end && !subscriber.closed) subscriber.next(n++);
		subscriber.complete();
	});
}
// node_modules/rxjs/dist/esm/internal/observable/using.js
function using(resourceFactory, observableFactory) {
	return new Observable((subscriber) => {
		const resource = resourceFactory();
		const result = observableFactory(resource);
		(result ? innerFrom(result) : EMPTY).subscribe(subscriber);
		return () => {
			if (resource) resource.unsubscribe();
		};
	});
}
export { animationFrameScheduler as C, asapScheduler as D, asap as E, animationFrames as O, animationFrame as S, queueScheduler as T, firstValueFrom as _, NEVER as a, VirtualAction as b, iif as c, fromEvent as d, forkJoin as f, bindCallback as g, bindNodeCallback as h, pairs as i, generate as l, defer as m, range as n, never as o, connectable as p, partition as r, merge as s, using as t, fromEventPattern as u, lastValueFrom as v, queue as w, VirtualTimeScheduler as x, isObservable as y };
