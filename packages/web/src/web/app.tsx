import { lazy, Suspense } from "react";
import { Route, Switch } from "wouter";
import { Provider } from "./components/provider";
import { AgentFeedback, RunableBadge } from "@runablehq/website-runtime";
import {
  Home,
  Shop,
  Collections,
  ProductPage,
  About,
  Contact,
  Privacy,
  NotFound,
} from "./pages/store";
const Admin = lazy(() => import("./pages/admin"));
export default function App() {
  return (
    <Provider>
      <Suspense fallback={<p className="wait">Loading the studio…</p>}>
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/shop" component={Shop} />
          <Route path="/collections/:slug?" component={Collections} />
          <Route path="/product/:slug" component={ProductPage} />
          <Route path="/about" component={About} />
          <Route path="/contact" component={Contact} />
          <Route path="/privacy" component={Privacy} />
          <Route path="/admin/:tab?" component={Admin} />
          <Route component={NotFound} />
        </Switch>
      </Suspense>
      {import.meta.env.DEV && <AgentFeedback />}
      <RunableBadge />
    </Provider>
  );
}
