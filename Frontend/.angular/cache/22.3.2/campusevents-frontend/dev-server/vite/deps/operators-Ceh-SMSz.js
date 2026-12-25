import { $t as not, Qt as filter, R as raceWith, tn as argsOrArgArray } from "./zipWith-D617aW5W.js";
// node_modules/rxjs/dist/esm/internal/operators/partition.js
function partition(predicate, thisArg) {
	return (source) => [filter(predicate, thisArg)(source), filter(not(predicate, thisArg))(source)];
}
// node_modules/rxjs/dist/esm/internal/operators/race.js
function race(...args) {
	return raceWith(...argsOrArgArray(args));
}
export { partition as n, race as t };
