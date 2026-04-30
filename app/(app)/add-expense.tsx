import { Redirect } from 'expo-router';

export default function AddExpenseScreen() {
  return <Redirect href={{ pathname: '/(app)/add-finance', params: { kind: 'expense' } }} />;
}
