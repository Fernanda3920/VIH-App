// screens/ProfileScreenWrapper.js

import React from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';

import InformationProfileScreen from '../components/InformationProfileScreen';
export default function ProfileScreenWrapper() {
    return (
        <SafeAreaView style={styles.container}>
            <InformationProfileScreen/>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5', // Debe coincidir con el fondo del InformationProfileScreen
    },
});