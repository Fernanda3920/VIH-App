// screens/TrackerScreen.js
import React from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';
// Asegúrate de que este archivo está en el directorio correcto, 
// o ajusta la ruta si es necesario. Si lo tienes como screens/MedicationTrackerScreen.js
// el path sería diferente. Asumo que está como screens/MedicationTrackerScreen.js
import MedicationTrackerScreen from '../components/MedicationTrackerScreen';

export default function TrackerScreen() {
    return (
        <SafeAreaView style={styles.container}>
            <MedicationTrackerScreen/>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#ecf0f1',
    },
});