import { MobileStages, fetchStages } from '../service/mobileStages';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import React, { useContext, useEffect, useState, useRef } from 'react';
import useTargetService from '../service/TargetService';

import { TargetDispatchContext } from '../state/TargetContext';
import { ThemeContext } from '../state/ThemeContext';
import { MyStackScreenProps } from '../common/NativeScreenTypes';
import { IResult } from '../model/OKRModel';

// Symbol keys remain local to the editor and are omitted from JSON.
const draftKey = Symbol('draft');
type StageRow = IResult & { [draftKey]?: number };
const rowKey = (row: StageRow) => row.id || 'draft-' + row[draftKey];

const EditTarget = ({
  navigation,
  route,
}: MyStackScreenProps<'EditTarget'>) => {
  const { target, initialResults: prepared } = route.params;
  const stages = useContext(MobileStages);
  const initialResults = React.useMemo(
    () => prepared ?? stages?.peek(target.id),
    [prepared, stages, target.id],
  );

  const targetService = useTargetService();
  const [description, onChangeDescription] = useState(target.description);
  const [targetName, onChangeTargetName] = useState(target.name);
  const [results, setResults] = useState<StageRow[]>(initialResults ?? []);
  const dispatch = useContext(TargetDispatchContext);
  const themeContext = useContext(ThemeContext);
  const colors = themeContext?.theme.colors;
  const [removed, setRemoved] = useState<string[]>([]);
  const nextKey = useRef(0);
  const updateCell = (row: StageRow, field: 'name' | 'value', text: string) => {
    setResults(current =>
      current.map(item =>
        rowKey(item) === rowKey(row) ? { ...item, [field]: text } : item,
      ),
    );
  };
  const [showError, setShowError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const needsResults = initialResults === undefined && !!target.id;
  const [stageStatus, setStageStatus] = useState(
    needsResults ? 'loading' : 'ready',
  );
  const [retry, setRetry] = useState(0);
  const blocked = saving || stageStatus !== 'ready';
  const tableBlocked = stages ? saving : blocked;
  const originalRows = useRef(initialResults);
  const savingRef = useRef(false);

  const onAddBtnPress = () => {
    const row = {
      [draftKey]: ++nextKey.current,
      id: '',
      targetId: target.id,
      name: '',
      value: '',
      creTime: new Date(),
    };
    setResults(current => [...current, row]);
  };

  const handleOKBtnPress = async () => {
    if (blocked || savingRef.current) return;
    setSaveError('');
    if (targetName.trim() === '') {
      setShowError(true);
      setSaveError('请填写目标名称');
      return;
    }
    stages?.invalidate(target.id);
    savingRef.current = true;
    setSaving(true);
    try {
      const savedTarget = {
        name: targetName,
        description: description,
        id: target.id,
        status: target.status ?? 0,
      };
      const addTargetRes = await targetService.saveTarget(savedTarget);
      if (
        String(addTargetRes.data.code) !== '200' ||
        addTargetRes.data.data === false
      )
        throw Error('保存目标失败');
      for (const id of removed) {
        const response = await targetService.deleteResult(id);
        if (
          String(response.data.code) !== '200' ||
          response.data.data === false
        )
          throw Error('删除阶段成果失败');
        setResults(current => current.filter(row => row.id !== id));
        setRemoved(current => current.filter(key => key !== id));
      }
      const originals = new Map(
        originalRows.current?.map(row => [row.id, row]),
      );
      const rows = results.filter(row => {
        if (removed.includes(row.id)) return false;
        if (!row.id) return !!(row.name.trim() || row.value.trim());
        if (!stages) return true;
        const original = originals.get(row.id);
        return row.name !== original?.name || row.value !== original?.value;
      });
      if (rows.length) {
        const response = await targetService.saveResult(rows);
        if (
          String(response.data.code) !== '200' ||
          response.data.data === false
        )
          throw Error('保存阶段成果失败');
      }
      dispatch({ type: 'Upsert', target: savedTarget });
      navigation.goBack();
    } catch (error) {
      console.error(error);
      setSaveError('未能全部保存，请检查后重试');
    } finally {
      stages?.invalidate(target.id);
      savingRef.current = false;
      setSaving(false);
    }
  };

  useEffect(() => {
    onChangeDescription(target.description);
    onChangeTargetName(target.name);
    setRemoved([]);
    originalRows.current = initialResults;
    setResults(initialResults ?? []);
    setSaveError('');
    setStageStatus(needsResults ? 'loading' : 'ready');
  }, [
    target.id,
    target.name,
    target.description,
    initialResults,
    needsResults,
  ]);

  useEffect(() => {
    if (!needsResults) return;
    let active = true;
    setStageStatus('loading');
    const request = stages
      ? stages.load(targetService, target.id)
      : fetchStages(targetService, target.id);
    request
      .then(rows => {
        if (!active) return;
        originalRows.current = rows;
        setResults(current => [
          ...rows,
          ...current.filter(row => row[draftKey] !== undefined),
        ]);
        setStageStatus('ready');
      })
      .catch(() => {
        if (active) setStageStatus('failed');
      });
    return () => {
      active = false;
    };
  }, [target.id, needsResults, targetService, stages, retry]);

  return (
    <KeyboardAvoidingView
      style={[
        styles.container,
        { backgroundColor: themeContext?.theme.colors.background },
      ]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={90}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.page}>
          {/* Input Section */}
          <View
            style={[
              styles.card,
              { backgroundColor: themeContext?.theme.colors.card },
            ]}
          >
            <View style={styles.inputGroup}>
              <Text
                style={[
                  styles.label,
                  { color: themeContext?.theme.colors.text },
                ]}
              >
                目标名称
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    borderColor: showError
                      ? themeContext?.theme.colors.error
                      : themeContext?.theme.colors.border,
                    color: themeContext?.theme.colors.text,
                    backgroundColor: themeContext?.theme.colors.background,
                  },
                ]}
                onChangeText={text => {
                  onChangeTargetName(text);
                  if (text.trim() === '') {
                    setShowError(true);
                  } else {
                    setShowError(false);
                  }
                }}
                value={targetName}
                placeholder="请输入目标名称"
                placeholderTextColor={themeContext?.theme.colors.text}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text
                style={[
                  styles.label,
                  { color: themeContext?.theme.colors.text },
                ]}
              >
                目标描述
              </Text>
              <TextInput
                style={[
                  styles.input,
                  styles.multilineInput,
                  {
                    borderColor: themeContext?.theme.colors.border,
                    color: themeContext?.theme.colors.text,
                    backgroundColor: themeContext?.theme.colors.background,
                  },
                ]}
                onChangeText={onChangeDescription}
                value={description}
                placeholder="请输入详细描述"
                placeholderTextColor={themeContext?.theme.colors.text}
                multiline
              />
            </View>
          </View>

          {/* Results List */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text
                style={[
                  styles.sectionTitle,
                  { color: themeContext?.theme.colors.text },
                ]}
              >
                阶段成果
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="新增一行"
                disabled={tableBlocked}
                onPress={onAddBtnPress}
                style={[styles.addButton, tableBlocked && { opacity: 0.45 }]}
              >
                <Text style={{ fontWeight: '600', color: colors?.primary }}>
                  ＋ 新增一行
                </Text>
              </Pressable>
            </View>

            {stageStatus === 'loading' && (
              <Text style={{ color: themeContext?.theme.colors.text }}>
                正在加载阶段成果…
              </Text>
            )}
            {stageStatus === 'failed' && (
              <Pressable
                accessibilityRole="button"
                onPress={() => setRetry(n => n + 1)}
              >
                <Text style={{ color: themeContext?.theme.colors.primary }}>
                  阶段成果加载失败，点此重试
                </Text>
              </Pressable>
            )}
            {(stageStatus === 'ready' || !!stages) && (
              <View
                style={[
                  styles.table,
                  {
                    borderColor: colors?.border,
                    backgroundColor: colors?.card,
                  },
                ]}
              >
                <View
                  style={[styles.row, { backgroundColor: colors?.background }]}
                >
                  <Text
                    style={[
                      styles.heading,
                      styles.first,
                      { color: colors?.text },
                    ]}
                  >
                    阶段名称
                  </Text>
                  <Text
                    style={[
                      styles.heading,
                      styles.second,
                      { color: colors?.text },
                    ]}
                  >
                    具体成果
                  </Text>
                  <Text
                    style={[
                      styles.heading,
                      styles.action,
                      { color: colors?.text },
                    ]}
                  >
                    操作
                  </Text>
                </View>
                {!results.length && stageStatus === 'ready' && (
                  <Pressable
                    disabled={tableBlocked}
                    onPress={onAddBtnPress}
                    style={[styles.empty, { borderColor: colors?.border }]}
                  >
                    <Text style={{ color: colors?.primary }}>
                      ＋ 添加第一行
                    </Text>
                  </Pressable>
                )}
                {results.map((row, index) => {
                  const deleted = removed.includes(row.id);
                  return (
                    <View
                      key={rowKey(row)}
                      style={[
                        styles.row,
                        styles.dataRow,
                        { borderColor: colors?.border },
                      ]}
                    >
                      {(['name', 'value'] as const).map(field => {
                        const name = field === 'name';
                        const label = name ? '阶段名称' : '具体成果';
                        return (
                          <TextInput
                            key={field}
                            accessibilityLabel={`第${index + 1}行${label}`}
                            placeholder={name ? '阶段名称' : '填写成果'}
                            placeholderTextColor={colors?.placeholder}
                            editable={!tableBlocked && !deleted}
                            multiline
                            scrollEnabled={false}
                            style={[
                              styles.cell,
                              name ? styles.first : styles.second,
                              {
                                color: colors?.text,
                                borderColor: colors?.border,
                              },
                              deleted && styles.deleted,
                            ]}
                            value={row[field]}
                            onChangeText={text => updateCell(row, field, text)}
                          />
                        );
                      })}
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${
                          deleted ? '撤销删除' : '删除'
                        }第${index + 1}行`}
                        disabled={tableBlocked}
                        style={styles.action}
                        onPress={() => {
                          if (!row.id)
                            setResults(current =>
                              current.filter(item => item !== row),
                            );
                          else
                            setRemoved(current =>
                              deleted
                                ? current.filter(id => id !== row.id)
                                : [...current, row.id],
                            );
                        }}
                      >
                        <Text
                          style={{
                            color: deleted ? colors?.primary : colors?.error,
                            fontSize: 13,
                          }}
                        >
                          {deleted ? '撤销' : '删除'}
                        </Text>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            )}
            {!!removed.length && (
              <Text style={{ marginTop: 8, color: colors?.error }}>
                保存时将删除 {removed.length} 行
              </Text>
            )}
          </View>

          {/* Action Buttons */}
          <View style={styles.buttonGroup}>
            {!!saveError && (
              <Text
                accessibilityLiveRegion="polite"
                style={{
                  color: themeContext?.theme.colors.error,
                  fontSize: 13,
                  marginBottom: 12,
                }}
              >
                {saveError}
              </Text>
            )}
            <Pressable
              style={[
                styles.primaryButton,
                blocked && { opacity: 0.55 },
                {
                  backgroundColor: themeContext?.theme.colors.primary,
                },
              ]}
              onPress={handleOKBtnPress}
              disabled={blocked}
              accessibilityRole="button"
              accessibilityState={{ disabled: blocked }}
            >
              <Text
                style={[
                  styles.buttonText,
                  { color: themeContext?.theme.dark ? '#1C1C1E' : '#fff' },
                ]}
              >
                {saving ? '保存中…' : '保存目标'}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { width: '100%', alignSelf: 'center', maxWidth: 800, flex: 1 },
  scrollContainer: {
    paddingBottom: 40,
    flexGrow: 1,
  },
  page: {
    flexGrow: 1,
    padding: 20,
  },
  card: {
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    marginBottom: 8,
    fontWeight: '500',
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 14,
    fontSize: 16,
  },
  multilineInput: {
    height: 84,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  table: { borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'stretch' },
  dataRow: { borderTopWidth: 1, minHeight: 50 },
  first: { flex: 2, minWidth: 0 },
  second: { flex: 3, minWidth: 0 },
  heading: {
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 12,
    paddingHorizontal: 10,
    textAlignVertical: 'center',
  },
  cell: {
    fontSize: 15,
    lineHeight: 21,
    paddingHorizontal: 10,
    paddingVertical: 13,
    borderRightWidth: 1,
    textAlignVertical: 'top',
  },
  action: {
    width: 56,
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
  },
  deleted: { opacity: 0.45, textDecorationLine: 'line-through' },
  empty: { borderTopWidth: 1, alignItems: 'center', paddingVertical: 18 },
  addButton: { paddingVertical: 10 },
  buttonGroup: {
    marginTop: 24,
  },
  primaryButton: {
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  buttonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default EditTarget;
