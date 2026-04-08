 import React, { useState, useEffect } from 'react';

import { View, StyleSheet, ScrollView, FlatList, TouchableOpacity, StatusBar, Dimensions } from 'react-native';

import {

  Provider as PaperProvider, MD3LightTheme, MD3DarkTheme,

  TextInput, Button, Text, Card, Switch, Appbar, Portal, Modal, Avatar, ProgressBar, SegmentedButtons, IconButton, Surface

} from 'react-native-paper';

import { Home, Receipt, Plus, Target, PiggyBank, TrendingUp, TrendingDown, CreditCard, PieChart, AlertCircle } from 'lucide-react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { format } from 'date-fns';


const { width } = Dimensions.get('window');


const formatCurrency = (value) => {

  if (!value) return "R$ 0,00";

  const amount = typeof value === 'number' ? value : parseInt(value.replace(/\D/g, '')) / 100;

  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

};


const parseCurrency = (value) => {

  if (!value) return 0;

  if (typeof value === 'number') return value;

  return parseInt(value.replace(/\D/g, '')) / 100;

};


// Ícones por Categoria

const getCategoryIcon = (category) => {

  switch (category) {

    case 'Alimentação': return 'food';

    case 'Transporte': return 'car';

    case 'Lazer': return 'controller-classic';

    case 'Saúde': return 'hospital-marker';

    case 'Salário': return 'cash-check';

    default: return 'tag';

  }

};


export default function App() {

  const [isDarkMode, setIsDarkMode] = useState(false);

  const [activeTab, setActiveTab] = useState('dashboard');

  const [isFirstRun, setIsFirstRun] = useState(true);

 

  const [userProfile, setUserProfile] = useState({ name: '', salary: '' });

  const [transactions, setTransactions] = useState([]);

  const [wallets, setWallets] = useState([{ balance: 0 }]);

 

  // Nova funcionalidade: Metas

  const [goal, setGoal] = useState({ name: 'Viagem', target: 2000 });

  const [isGoalModalVisible, setIsGoalModalVisible] = useState(false);

 

  const [visible, setVisible] = useState(false);

  const [tData, setTData] = useState({ description: '', amount: '', type: 'expense', category: 'Alimentação' });


  const theme = isDarkMode ? {

    ...MD3DarkTheme,

    colors: { ...MD3DarkTheme.colors, primary: '#818cf8', background: '#0f172a', surface: '#1e293b', onSurface: '#f8fafc' }

  } : {

    ...MD3LightTheme,

    colors: { ...MD3LightTheme.colors, primary: '#4f46e5', background: '#f8fafc', surface: '#ffffff' }

  };


  useEffect(() => { loadData(); }, []);


  const loadData = async () => {

    const saved = await AsyncStorage.getItem('@flowpay_v7');

    if (saved) {

      const parsed = JSON.parse(saved);

      setUserProfile(parsed.userProfile);

      setTransactions(parsed.transactions || []);

      setWallets(parsed.wallets || []);

      setGoal(parsed.goal || { name: 'Reserva', target: 1000 });

      setIsFirstRun(false);

    }

  };


  const saveData = async (p, t, w, g) => {

    await AsyncStorage.setItem('@flowpay_v7', JSON.stringify({ userProfile: p, transactions: t, wallets: w, goal: g }));

  };


  const handleAddTransaction = () => {

    if (!tData.description || !tData.amount) return;

    const val = parseCurrency(tData.amount);

    const newT = { id: Date.now().toString(), ...tData, amount: val, date: new Date().toISOString() };

   

    const updatedT = [newT, ...transactions];

    const newBalance = tData.type === 'income' ? wallets[0].balance + val : wallets[0].balance - val;

    const updatedW = [{ balance: newBalance }];


    setTransactions(updatedT);

    setWallets(updatedW);

    saveData(userProfile, updatedT, updatedW, goal);

    setVisible(false);

    setTData({ description: '', amount: '', type: 'expense', category: 'Alimentação' });

  };


  const totalIncome = transactions.filter(t => t.type === 'income').reduce((a, b) => a + b.amount, 0);

  const totalExpense = transactions.filter(t => t.type === 'expense').reduce((a, b) => a + b.amount, 0);

  const balance = wallets[0]?.balance || 0;

 

  // Lógica da Meta (Piggy Bank)

  const goalProgress = Math.min(balance / goal.target, 1);

  const freeBalance = Math.max(balance - goal.target, 0);


  if (isFirstRun) {

    return (

      <PaperProvider theme={theme}>

        <View style={[styles.onboarding, { backgroundColor: theme.colors.background }]}>

          <Avatar.Icon size={80} icon="wallet-outline" style={{backgroundColor: theme.colors.primary, marginBottom: 20}} />

          <Text variant="headlineMedium" style={styles.bold}>Bem-vindo ao Flowpay</Text>

          <Card style={[styles.card, {width: '100%', marginTop: 20}]}>

            <Card.Content>

              <TextInput label="Seu Nome" value={userProfile.name} onChangeText={t => setUserProfile({...userProfile, name: t})} mode="outlined" style={styles.input} />

              <TextInput label="Renda Mensal" value={userProfile.salary} onChangeText={t => setUserProfile({...userProfile, salary: formatCurrency(t)})} keyboardType="numeric" mode="outlined" style={styles.input} />

              <Button mode="contained" onPress={() => {

                const initialVal = parseCurrency(userProfile.salary);

                const tInit = { id: 'init', description: 'Carga Inicial', amount: initialVal, type: 'income', category: 'Salário', date: new Date().toISOString() };

                setTransactions([tInit]); setWallets([{balance: initialVal}]); setIsFirstRun(false);

                saveData(userProfile, [tInit], [{balance: initialVal}], goal);

              }} style={styles.btn}>Entrar no App</Button>

            </Card.Content>

          </Card>

        </View>

      </PaperProvider>

    );

  }


  return (

    <PaperProvider theme={theme}>

      <StatusBar barStyle={isDarkMode ? "light-content" : "dark-content"} />

      <Appbar.Header style={{ backgroundColor: theme.colors.background }}>

        <Appbar.Content title={`Flowpay`} titleStyle={styles.bold} />

        <IconButton icon={isDarkMode ? "weather-sunny" : "weather-night"} onPress={() => setIsDarkMode(!isDarkMode)} />

      </Appbar.Header>


      <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]}>

        {activeTab === 'dashboard' ? (

          <>

            {/* SALDO PRINCIPAL COM LÓGICA DE RESERVA */}

            <Card style={[styles.mainCard, { backgroundColor: theme.colors.primary }]}>

              <Card.Content>

                <View style={styles.rowBetween}>

                  <View>

                    <Text variant="labelLarge" style={{ color: 'rgba(255,255,255,0.7)' }}>Saldo Total</Text>

                    <Text variant="displaySmall" style={[styles.bold, { color: '#fff' }]}>{formatCurrency(balance)}</Text>

                  </View>

                  <CreditCard color="#fff" size={32} opacity={0.5} />

                </View>

               

                <Surface style={styles.freeBalanceBadge} elevation={0}>

                   <Text variant="labelSmall" style={{color: '#fff'}}>Disponível para uso: {formatCurrency(freeBalance)}</Text>

                </Surface>

              </Card.Content>

            </Card>


            {/* PIGGY BANK (METAS) */}

            <View style={styles.rowBetween}>

               <Text variant="titleMedium" style={[styles.sectionTitle, {color: theme.colors.onSurface}]}>Piggy Bank (Metas)</Text>

               <IconButton icon="pencil" size={20} onPress={() => setIsGoalModalVisible(true)} />

            </View>

            <Card style={styles.card}>

              <Card.Content>

                <View style={styles.rowBetween}>

                  <View style={styles.row}>

                    <PiggyBank color={theme.colors.primary} size={24} />

                    <Text variant="bodyLarge" style={[styles.bold, {marginLeft: 10, color: theme.colors.onSurface}]}>{goal.name}</Text>

                  </View>

                  <Text variant="bodyMedium" style={{color: theme.colors.onSurface}}>{(goalProgress * 100).toFixed(0)}%</Text>

                </View>

                <ProgressBar progress={goalProgress} color={theme.colors.primary} style={styles.progress} />

                <Text variant="labelSmall" style={{color: theme.colors.onSurfaceVariant, marginTop: 8}}>

                  Faltam {formatCurrency(Math.max(goal.target - balance, 0))} para sua meta.

                </Text>

              </Card.Content>

            </Card>


            {/* RESUMO DE FLUXO */}

            <Text variant="titleMedium" style={[styles.sectionTitle, {color: theme.colors.onSurface, marginTop: 20}]}>Fluxo do Mês</Text>

            <View style={styles.rowBetween}>

               <Card style={[styles.miniCard, {borderLeftColor: '#22c55e'}]}>

                 <Card.Content>

                    <TrendingUp size={20} color="#22c55e" />

                    <Text variant="labelSmall" style={{marginTop: 5, color: theme.colors.onSurfaceVariant}}>Entradas</Text>

                    <Text variant="titleMedium" style={[styles.bold, {color: '#22c55e'}]}>{formatCurrency(totalIncome)}</Text>

                 </Card.Content>

               </Card>

               <Card style={[styles.miniCard, {borderLeftColor: '#ef4444'}]}>

                 <Card.Content>

                    <TrendingDown size={20} color="#ef4444" />

                    <Text variant="labelSmall" style={{marginTop: 5, color: theme.colors.onSurfaceVariant}}>Saídas</Text>

                    <Text variant="titleMedium" style={[styles.bold, {color: '#ef4444'}]}>{formatCurrency(totalExpense)}</Text>

                 </Card.Content>

               </Card>

            </View>

          </>

        ) : (

          <View style={{paddingBottom: 100}}>

            <Text variant="headlineSmall" style={[styles.bold, {color: theme.colors.onSurface, marginBottom: 20}]}>Atividade Recente</Text>

            {transactions.map(item => (

              <Card key={item.id} style={[styles.card, {marginBottom: 10}]}>

                <View style={styles.transactionRow}>

                  <Avatar.Icon size={40} icon={getCategoryIcon(item.category)} style={{backgroundColor: item.type === 'income' ? '#dcfce7' : '#fee2e2'}} color={item.type === 'income' ? '#166534' : '#991b1b'} />

                  <View style={{flex: 1, marginLeft: 15}}>

                    <Text variant="bodyLarge" style={[styles.bold, {color: theme.colors.onSurface}]}>{item.description}</Text>

                    <Text variant="labelSmall" style={{color: theme.colors.onSurfaceVariant}}>{item.category} • {format(new Date(item.date), 'dd/MM')}</Text>

                  </View>

                  <Text style={[styles.bold, {color: item.type === 'income' ? '#22c55e' : theme.colors.onSurface}]}>

                    {item.type === 'income' ? '+' : '-'} {formatCurrency(item.amount)}

                  </Text>

                </View>

              </Card>

            ))}

          </View>

        )}

        <View style={{height: 120}} />

      </ScrollView>


      {/* FOOTER NAV CUSTOMIZADO */}

      <Surface style={[styles.nav, { backgroundColor: theme.colors.surface }]} elevation={4}>

        <TouchableOpacity onPress={() => setActiveTab('dashboard')} style={styles.navBtn}>

          <Home color={activeTab === 'dashboard' ? theme.colors.primary : '#94a3b8'} size={24} />

          <Text style={{fontSize: 10, color: activeTab === 'dashboard' ? theme.colors.primary : '#94a3b8'}}>Início</Text>

        </TouchableOpacity>

       

        <TouchableOpacity onPress={() => setVisible(true)} style={styles.fab}>

          <Plus color="#fff" size={32} />

        </TouchableOpacity>


        <TouchableOpacity onPress={() => setActiveTab('transactions')} style={styles.navBtn}>

          <Receipt color={activeTab === 'transactions' ? theme.colors.primary : '#94a3b8'} size={24} />

          <Text style={{fontSize: 10, color: activeTab === 'transactions' ? theme.colors.primary : '#94a3b8'}}>Extrato</Text>

        </TouchableOpacity>

      </Surface>


      {/* MODAL NOVA TRANSAÇÃO */}

      <Portal>

        <Modal visible={visible} onDismiss={() => setVisible(false)} contentContainerStyle={[styles.modal, { backgroundColor: theme.colors.surface }]}>

          <Text variant="headlineSmall" style={[styles.bold, {color: theme.colors.onSurface, marginBottom: 20}]}>Novo Registro</Text>

          <SegmentedButtons

            value={tData.type}

            onValueChange={v => setTData({...tData, type: v})}

            buttons={[{value: 'expense', label: 'Saída'}, {value: 'income', label: 'Entrada'}]}

            style={{marginBottom: 15}}

          />

          <TextInput label="Descrição" value={tData.description} onChangeText={t => setTData({...tData, description: t})} mode="outlined" style={styles.input} />

          <TextInput label="Valor" value={tData.amount} onChangeText={t => setTData({...tData, amount: formatCurrency(t)})} keyboardType="numeric" mode="outlined" style={styles.input} />

         

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginVertical: 10}}>

            {['Alimentação', 'Transporte', 'Lazer', 'Saúde', 'Moradia', 'Salário'].map(c => (

              <Button key={c} mode={tData.category === c ? "contained" : "outlined"} onPress={() => setTData({...tData, category: c})} style={{marginRight: 8}} compact>{c}</Button>

            ))}

          </ScrollView>

          <Button mode="contained" onPress={handleAddTransaction} style={styles.mainBtn}>Confirmar</Button>

        </Modal>


        {/* MODAL EDITAR META */}

        <Modal visible={isGoalModalVisible} onDismiss={() => setIsGoalModalVisible(false)} contentContainerStyle={[styles.modal, { backgroundColor: theme.colors.surface }]}>

          <Text variant="headlineSmall" style={[styles.bold, {color: theme.colors.onSurface, marginBottom: 20}]}>Configurar Meta</Text>

          <TextInput label="Nome da Meta (Ex: Viagem)" value={goal.name} onChangeText={t => setGoal({...goal, name: t})} mode="outlined" style={styles.input} />

          <TextInput label="Valor do Objetivo" value={goal.target.toString()} onChangeText={t => setGoal({...goal, target: Number(t) || 0})} keyboardType="numeric" mode="outlined" style={styles.input} />

          <Button mode="contained" onPress={() => { saveData(userProfile, transactions, wallets, goal); setIsGoalModalVisible(false); }} style={styles.mainBtn}>Salvar Meta</Button>

        </Modal>

      </Portal>

    </PaperProvider>

  );

}


const styles = StyleSheet.create({

  container: { flex: 1, padding: 15 },

  onboarding: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 25 },

  bold: { fontWeight: '800' },

  card: { borderRadius: 20, elevation: 0, borderWidth: 1, borderColor: 'rgba(0,0,0,0.05)' },

  mainCard: { borderRadius: 28, padding: 15, marginBottom: 20, elevation: 8 },

  freeBalanceBadge: { backgroundColor: 'rgba(255,255,255,0.2)', padding: 8, borderRadius: 12, marginTop: 15, alignItems: 'center' },

  input: { marginBottom: 12 },

  sectionTitle: { fontWeight: '700' },

  row: { flexDirection: 'row', alignItems: 'center' },

  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },

  progress: { height: 10, borderRadius: 10, marginTop: 15 },

  miniCard: { width: '48%', borderRadius: 16, borderLeftWidth: 6 },

  transactionRow: { flexDirection: 'row', alignItems: 'center', padding: 15 },

  nav: { position: 'absolute', bottom: 0, width: '100%', height: 85, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', borderTopLeftRadius: 30, borderTopRightRadius: 30 },

  navBtn: { alignItems: 'center', padding: 10 },

  fab: { backgroundColor: '#4f46e5', width: 64, height: 64, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginTop: -50, elevation: 6, transform: [{rotate: '45deg'}] },

  modal: { padding: 25, margin: 20, borderRadius: 30 },

  mainBtn: { marginTop: 10, paddingVertical: 5, borderRadius: 12 }

}); 