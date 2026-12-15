// Module hook for count-tests.mjs: answers 'node:test' with a stand-in that counts test() calls and never runs them.
const counter = `
const count = () => { globalThis.__testCount = (globalThis.__testCount || 0) + 1; };
export const test = Object.assign(count, {});
test.skip = test.only = test.todo = test;
export default test;
`;

export const resolve = (specifier, context, nextResolve) => {
  if (specifier !== 'node:test') return nextResolve(specifier, context);
  return { url: `data:text/javascript,${encodeURIComponent(counter)}`, shortCircuit: true };
};
