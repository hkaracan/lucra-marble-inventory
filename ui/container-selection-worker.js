importScripts('sizing.js?v=5af26d68aa17','container-core.js?v=cbd4a7585468','container-selection.js?v=e3d1da505104');

self.onmessage = ({ data }) => {
  const { base, lots, amounts } = data;
  self.postMessage(self.LucraContainerSelection.preview(base,lots,amounts));
};
