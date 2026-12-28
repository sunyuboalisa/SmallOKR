import { MobileStages, fetchStages } from '../service/mobileStages';
import { useContext, useCallback, useEffect, useRef } from 'react';
import { Alert } from 'react-native';
import { ITarget } from '../model/OKRModel';
import useTargetService from '../service/TargetService';

export function usePrepareTargetEditor() {
  const cache = useContext(MobileStages);
  const service = useTargetService();
  const opening = useRef(false);
  const active = useRef(true);

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);

  return useCallback(
    async (target: ITarget, isNew = false) => {
      if (opening.current) return;
      opening.current = true;
      try {
        const results = isNew
          ? []
          : await (cache?.load(service, target.id) ??
              fetchStages(service, target.id));
        if (!active.current) return;
        return { target, initialResults: results };
      } catch {
        if (active.current)
          Alert.alert('无法打开目标', '阶段成果加载失败，请重试');
      } finally {
        opening.current = false;
      }
    },
    [cache, service],
  );
}
