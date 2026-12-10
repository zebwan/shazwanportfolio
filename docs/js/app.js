/* Starts it all: the stage (Grid, 3D), the footer's Lab box, then the first view. */
(function () {
  "use strict";
  var App = window.App;
  if (window.Stage && Stage.init) { try { Stage.init(App); } catch (e) { console.error(e); } }
  var lab = document.getElementById("lab");
  if (lab && window.LabKit && LabKit.box) { try { LabKit.box(lab); } catch (e) { console.error(e); } }
  App.start();
})();
