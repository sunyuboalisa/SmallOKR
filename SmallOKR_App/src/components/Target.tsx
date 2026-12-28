import { MobileStages } from '../service/mobileStages';
import HeaderAddButton from './HeaderAddButton';
import { useLayout } from '../hooks/useLayout';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import React, { useContext, useState, useCallback, memo } from 'react';
import { FlatList } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { TargetContext, TargetDispatchContext } from '../state/TargetContext';
import { Card } from './Card';
import useTargetService from '../service/TargetService';
import { ITarget } from '../model/OKRModel';
import { ThemeContext } from '../state/ThemeContext';
import {
  MyStackParamList,
  MyStackScreenProps,
} from '../common/NativeScreenTypes';
import {
  NavigationProp,
  useNavigation,
  useIsFocused,
} from '@react-navigation/native';
import { useUUID } from '../hooks/useUUID';

const TargetHeaderRight = () => {
  const navigation = useNavigation<NavigationProp<MyStackParamList>>();
  const uuid = useUUID();

  const onAddBtnPress = () =>
    navigation.navigate('EditTarget', {
      target: { description: '', name: '', id: uuid.generateUUID(), status: 0 },
      initialResults: [],
    });
  return <HeaderAddButton label="新增目标" onPress={onAddBtnPress} />;
};

const TargetRow = memo(
  ({
    item,
    color,
    onPress,
    onLongPress,
  }: {
    item: ITarget;
    color: string | undefined;
    onPress: (item: ITarget) => void;
    onLongPress: (item: ITarget) => void;
  }) => (
    <Card
      color={color}
      description={item.description}
      title={item.name}
      handlePress={() => onPress(item)}
      handleLongPress={() => onLongPress(item)}
    />
  ),
);

const Target = ({ navigation }: MyStackScreenProps<'Target'>) => {
  const { columns, floatingAdd } = useLayout();
  const targetService = useTargetService();

  const themeContext = useContext(ThemeContext);
  const [modalVisible, setModalVisible] = useState(false);
  const targetContext = useContext(TargetContext);
  const focused = useIsFocused();
  const stages = useContext(MobileStages);
  React.useEffect(() => {
    if (!focused) return;
    // Bound speculative reads even for large lists.
    for (const target of targetContext.targets.slice(0, 3))
      stages?.prefetch(targetService, target.id);
  }, [focused, stages, targetService, targetContext.targets]);
  const dispatch = useContext(TargetDispatchContext);
  const [selectedTarget, setSelectedTarget] = useState<ITarget>();
  const closeModal = () => {
    setModalVisible(false);
  };
  const handlePress = useCallback(
    (target: ITarget) => {
      stages?.prefetch(targetService, target.id);
      navigation.navigate('EditTarget', { target });
    },
    [navigation, stages, targetService],
  );
  const handleLongPress = useCallback((target: ITarget) => {
    setSelectedTarget(target);
    setModalVisible(true);
  }, []);
  const color = themeContext?.theme.colors.card;
  const renderItem = useCallback(
    ({ item }: { item: ITarget }) => (
      <TargetRow
        item={item}
        color={color}
        onPress={handlePress}
        onLongPress={handleLongPress}
      />
    ),
    [color, handlePress, handleLongPress],
  );
  const handleDelete = async () => {
    if (selectedTarget) {
      try {
        await targetService.deleteTarget(selectedTarget.id);
        stages?.invalidate(selectedTarget.id);
        dispatch({ type: 'Delete', targetId: selectedTarget.id });
      } catch (error) {
        console.error('删除目标失败：', error);
        return;
      }
    }
    setModalVisible(false);
  };
  const handleEditTarget = () => {
    closeModal();
    if (selectedTarget) handlePress(selectedTarget);
  };
  const handleFinishTarget = async () => {
    if (selectedTarget) {
      await targetService.saveTarget({
        ...selectedTarget,
        status: 2,
      });
      closeModal();
    }
  };

  // useEffect(() => {
  // const loadTargets = async () => {
  //   try {
  //     const res = await targetService.getTargets();
  //     let data = res.data.data;
  //     const newState = data.map(
  //       (value: { id: any; name: any; description: any }) => ({
  //         id: value.id,
  //         name: value.name,
  //         description: value.description,
  //       }),
  //     );
  //     dispatch({ type: 'Load', targets: newState });
  //   } catch (e) {
  //     console.log('targets error：', e);
  //   }
  // };
  // loadTargets();
  // }, [dispatch, targetService]);

  return (
    <View
      style={{
        ...styles.container,
        backgroundColor: themeContext?.theme.colors.background,
      }}
    >
      <FlatList
        contentContainerStyle={
          floatingAdd && { paddingTop: 14, paddingBottom: 92 }
        }
        key={columns}
        numColumns={columns}
        renderItem={({ item }) => (
          <View
            style={{
              width: columns === 3 ? '33.333%' : columns === 2 ? '50%' : '100%',
            }}
          >
            {renderItem({ item })}
          </View>
        )}
        keyExtractor={item => item.id}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        data={targetContext.targets}
        ListEmptyComponent={
          <Text
            style={{
              color: themeContext?.theme.colors.placeholder,
              textAlign: 'center',
              paddingTop: 40,
              fontSize: 14,
            }}
          >
            暂无目标，点击加号添加
          </Text>
        }
      />
      {floatingAdd && <TargetHeaderRight />}
      <Modal
        animationType="fade" // 改为淡入淡出动画
        transparent={true}
        visible={modalVisible}
        onRequestClose={closeModal}
      >
        <TouchableOpacity
          style={styles.modalMask}
          activeOpacity={1}
          onPress={closeModal}
        >
          <View style={styles.modalOuterContainer}>
            <View style={styles.modalContent}>
              <View style={styles.modalHandle} />

              <TouchableOpacity
                onPress={() => {
                  handleFinishTarget();
                  closeModal();
                }}
                style={styles.modalBtn}
              >
                <Ionicons
                  name="checkmark-circle"
                  size={22}
                  style={styles.modalBtnIcon}
                />
                <Text style={styles.modalBtnText}>标记完成目标</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  handleEditTarget();
                }}
                style={styles.modalBtn}
              >
                <Ionicons
                  name="create-outline"
                  size={22}
                  style={styles.modalBtnIcon}
                />
                <Text style={styles.modalBtnText}>编辑目标</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleDelete}
                style={[styles.modalBtn, styles.lastModalBtn]}
              >
                <Ionicons
                  name="trash-outline"
                  size={22}
                  style={[styles.modalBtnIcon, styles.dangerIcon]}
                />
                <Text style={[styles.modalBtnText, styles.dangerText]}>
                  删除任务
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  title: {
    fontSize: 24,
  },
  modalMask: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalOuterContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 40, // 控制底部距离
  },
  modalContent: {
    width: '100%',
    maxWidth: 400, // 限制最大宽度
    backgroundColor: '#FFF',
    borderRadius: 16, // 统一圆角
    paddingBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 5,
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    alignSelf: 'center',
    marginVertical: 12,
  },
  modalBtn: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#EEEEEE',
  },
  lastModalBtn: {
    borderBottomWidth: 0, // 最后一项无边框
  },
  modalBtnText: {
    fontSize: 16,
    flex: 1,
    color: '#333',
  },
  modalBtnIcon: {
    marginRight: 16,
    color: '#666',
  },
  dangerIcon: {
    color: '#FF3B30',
  },
  dangerText: {
    color: '#FF3B30',
  },
  resultsContainer: {
    flex: 2,
    alignItems: 'center',
  },
  okBtnContainer: {
    flex: 1,
    alignItems: 'center',
  },
  okBtn: {
    width: '80%',
    height: 50,
    marginTop: 30,
    backgroundColor: '#007eff',
    borderRadius: 8,
    justifyContent: 'center',
  },
  btnText: {
    fontSize: 24,
    textAlign: 'center',
    color: 'white',
  },
});

export { TargetHeaderRight, Target };
