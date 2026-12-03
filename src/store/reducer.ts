import type { Subscription } from '../types';
import { exampleData, REFERENCE_DATE, type AppState } from './exampleData';
import { addMonths } from './format';

export type Action =
  | { type: 'approveRequest'; id: string }
  | { type: 'declineRequest'; id: string }
  | { type: 'recordPurchase'; id: string; amountEur?: number; purchaseDate?: string }
  | { type: 'cancelSubscription'; id: string }
  | { type: 'addEmployee'; name: string; email: string; role?: string; id: string }
  | { type: 'removeEmployee'; id: string }
  | { type: 'addSubscription'; subscription: Subscription; employeeId: string }
  | { type: 'reset' }
  | { type: 'clear' }
  /** Shared workspace: replace everything with what Supabase returned. */
  | { type: 'replace'; state: AppState };

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'approveRequest':
      return {
        ...state,
        requests: state.requests.map((r) =>
          r.id === action.id && r.status === 'pending' ? { ...r, status: 'approved' } : r,
        ),
      };

    case 'declineRequest':
      return {
        ...state,
        requests: state.requests.map((r) =>
          r.id === action.id && r.status === 'pending' ? { ...r, status: 'declined' } : r,
        ),
      };

    case 'recordPurchase': {
      const request = state.requests.find((r) => r.id === action.id);
      if (!request || request.status !== 'approved') return state;
      const subscription: Subscription = {
        id: `sub-${request.id}`,
        tool: request.tool,
        seats: 1,
        monthlyCostEur: action.amountEur ?? request.monthlyCostEur,
        renewalDate: addMonths(action.purchaseDate ?? REFERENCE_DATE, 1),
        status: 'active',
      };
      return {
        subscriptions: [...state.subscriptions, subscription],
        employees: state.employees.map((e) =>
          e.id === request.employeeId
            ? { ...e, subscriptionIds: [...e.subscriptionIds, subscription.id] }
            : e,
        ),
        requests: state.requests.map((r) =>
          r.id === request.id ? { ...r, status: 'purchased' } : r,
        ),
      };
    }

    case 'cancelSubscription':
      return {
        ...state,
        subscriptions: state.subscriptions.map((s) =>
          s.id === action.id ? { ...s, status: 'cancelled' } : s,
        ),
      };

    case 'addEmployee':
      return {
        ...state,
        employees: [
          ...state.employees,
          {
            id: action.id,
            name: action.name,
            email: action.email,
            ...(action.role ? { role: action.role } : {}),
            subscriptionIds: [],
          },
        ],
      };

    // Their subscriptions stay (without an owner); their requests go with them.
    case 'removeEmployee':
      return {
        ...state,
        employees: state.employees.filter((e) => e.id !== action.id),
        requests: state.requests.filter((r) => r.employeeId !== action.id),
      };

    case 'addSubscription': {
      if (!state.employees.some((e) => e.id === action.employeeId)) return state;
      return {
        ...state,
        subscriptions: [...state.subscriptions, action.subscription],
        employees: state.employees.map((e) =>
          e.id === action.employeeId
            ? { ...e, subscriptionIds: [...e.subscriptionIds, action.subscription.id] }
            : e,
        ),
      };
    }

    case 'reset':
      return structuredClone(exampleData);

    // Empty workspace: no employees, subscriptions or requests, so every total is 0.
    case 'clear':
      return { subscriptions: [], employees: [], requests: [] };

    case 'replace':
      return action.state;
  }
}
