import { Redirect } from 'expo-router';

export default function AddIncomeScreen() {
  return <Redirect href={{ pathname: '/(app)/add-finance', params: { kind: 'income' } }} />;
}
