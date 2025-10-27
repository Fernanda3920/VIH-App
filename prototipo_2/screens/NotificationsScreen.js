import React, { useState, useEffect } from 'react';
import { View, Text, SafeAreaView, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowBanner: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
    }),
});

// 🕘 Hora fija para todos los mensajes
const FIXED_HOUR = 23;
const FIXED_MINUTE = 59;
const DAYS_TO_SCHEDULE = 3; // Solo 3 días

const scheduleNotifications = async () => {
    try {
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        if (existingStatus !== 'granted') {
            const { status } = await Notifications.requestPermissionsAsync();
            finalStatus = status;
        }

        if (finalStatus !== 'granted') {
            Alert.alert('Permiso Denegado', 'Necesitas habilitar notificaciones.');
            return [];
        }

        // Cancelar notificaciones previas de este tipo
        const allScheduled = await Notifications.getAllScheduledNotificationsAsync();
        for (const n of allScheduled) {
            if (n.content?.data?.type === 'motivacional') {
                await Notifications.cancelScheduledNotificationAsync(n.identifier);
            }
        }

        const notificationIds = [];

        for (let day = 0; day < DAYS_TO_SCHEDULE; day++) {
            const triggerDate = new Date();
            triggerDate.setDate(triggerDate.getDate() + day);
            triggerDate.setHours(FIXED_HOUR, FIXED_MINUTE, 0, 0);

            // Solo programar si es en el futuro
            if (triggerDate > new Date()) {
                try {
                    const id = await Notifications.scheduleNotificationAsync({
                        content: {
                            title: '💡 Mensaje Motivacional',
                            body: '¡Es hora de tu recordatorio diario!',
                            sound: true,
                            data: { type: 'motivacional', day: day + 1 },
                        },
                        trigger: { type: 'date', date: triggerDate },
                    });
                    notificationIds.push(id);
                } catch (error) {
                    console.error(`Error programando día ${day + 1}:`, error);
                }
            }
        }

        return notificationIds;
    } catch (error) {
        console.error('Error al programar notificaciones:', error);
        return [];
    }
};

export default function NotificationsScreen() {
    const [isScheduling, setIsScheduling] = useState(false);
    const [isScheduled, setIsScheduled] = useState(false);

    const handleProgramNotifications = async () => {
        setIsScheduling(true);
        const ids = await scheduleNotifications();
        setIsScheduling(false);

        if (ids.length > 0) {
            setIsScheduled(true);
            Alert.alert(
                '✅ Notificaciones Programadas',
                `Se programaron ${ids.length} recordatorios a las ${String(FIXED_HOUR).padStart(2, '0')}:${String(FIXED_MINUTE).padStart(2, '0')} durante ${DAYS_TO_SCHEDULE} días.`
            );
        } else {
            Alert.alert('⚠️ Sin Notificaciones', 'No se pudieron programar las notificaciones.');
        }
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#f5f5f5' }}>
            <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 20, alignItems: 'center' }}>
                <Text style={{ fontSize: 26, fontWeight: 'bold', marginBottom: 10 }}>🔔 Mensajes Motivacionales</Text>
                <Text style={{ fontSize: 14, color: '#7f8c8d', textAlign: 'center', marginBottom: 20 }}>
                    Recibirás recordatorios diarios automáticamente.
                </Text>

                <TouchableOpacity
                    style={{
                        backgroundColor: isScheduling ? '#95a5a6' : '#27ae60',
                        padding: 18,
                        borderRadius: 12,
                        alignItems: 'center',
                        width: '100%',
                    }}
                    disabled={isScheduling}
                    onPress={handleProgramNotifications}
                >
                    {isScheduling ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={{ color: 'white', fontSize: 18, fontWeight: 'bold' }}>
                            {isScheduled ? '🔄 Reprogramar Mensajes' : '✅ Programar Mensajes Diarios'}
                        </Text>
                    )}
                </TouchableOpacity>

                {isScheduled && (
                    <View style={{
                        backgroundColor: '#d4edda',
                        padding: 15,
                        borderRadius: 10,
                        marginTop: 20,
                        borderLeftWidth: 4,
                        borderLeftColor: '#27ae60',
                        width: '100%',
                    }}>
                        <Text style={{ fontSize: 14, color: '#155724', lineHeight: 20 }}>
                            ✅ ¡Notificaciones activas!  
                            Recibirás mensajes diarios durante {DAYS_TO_SCHEDULE} días a las {String(FIXED_HOUR).padStart(2,'0')}:{String(FIXED_MINUTE).padStart(2,'0')}.
                        </Text>
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}
