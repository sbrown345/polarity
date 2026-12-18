import Toybox.Application;
import Toybox.Lang;
import Toybox.WatchUi;

class PolarityApp extends Application.AppBase {
    function initialize() {
        AppBase.initialize();
    }

    function getInitialView() as [WatchUi.Views] or [WatchUi.Views, WatchUi.InputDelegates] {
        var view = new PolarityView();
        return [view, new PolarityDelegate(view)];
    }
}
