import React, { createContext, Dispatch, useReducer } from 'react';
import { IResult, ITarget } from '../model/OKRModel';
import { TargetAction } from './Actions';

interface TargetState {
  targets: ITarget[];
  results: IResult[];
  reload: boolean;
}

const initialTargetState: TargetState = {
  targets: [],
  results: [],
  reload: false,
};
const initialDispatch: Dispatch<TargetAction> = (action: TargetAction) => {};

const TargetContext = createContext(initialTargetState);
const TargetDispatchContext = createContext(initialDispatch);

const TargetContextProvider = (props: { children: React.ReactNode }) => {
  const TargetReducer = (state: TargetState, action: TargetAction) => {
    switch (action.type) {
      case 'Upsert': {
        const targets = [...state.targets];
        const index = targets.findIndex(item => item.id === action.target.id);
        if (index === -1) targets.push(action.target);
        else targets[index] = { ...targets[index], ...action.target };
        return { ...state, targets };
      }
      case 'Add':
        return { ...state, targets: [...state.targets, action.newTarget] };
      case 'Delete':
        const filteredTargets = state.targets.filter(
          target => target.id !== action.targetId,
        );
        return { ...state, targets: filteredTargets };
      case 'Load':
        return { ...state, targets: action.targets };
      case 'AddResult':
        return { ...state, results: [...state.results, action.newResult] };
      case 'ChangeResult':
        const newResults = state.results.map(item => {
          if (item.id == action.newResult.id) {
            return action.newResult;
          }
          return item;
        });
        return { ...state, results: newResults };
      case 'LoadResult':
        return { ...state, results: action.results };
      case 'DeleteResult':
        const filteredResults = state.results.filter(
          result => result.id !== action.resultId,
        );
        return { ...state, results: filteredResults };
      case 'Reload':
        return { ...state, reload: action.reload };
    }

    return state;
  };

  const [state, dispatch] = useReducer(TargetReducer, initialTargetState);

  return (
    <TargetContext.Provider value={state}>
      <TargetDispatchContext.Provider value={dispatch}>
        {props.children}
      </TargetDispatchContext.Provider>
    </TargetContext.Provider>
  );
};

export { TargetContext, TargetDispatchContext, TargetContextProvider };
