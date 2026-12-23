importScripts('sizing.js?v=c92aefd88908','container-core.js?v=fb50f264db4c','container-selection.js?v=a7ceb52ab11b');

self.onmessage = ({ data }) => {
  const { base, lots, amounts } = data;
  self.postMessage(self.LucraContainerSelection.preview(base,lots,amounts));
};
