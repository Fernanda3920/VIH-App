// screens/MedicationTrackerScreen.js
import React, { useState, useEffect, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Alert,
    ActivityIndicator,
    ScrollView,
    Platform,
} from 'react-native';
import * as Notifications from 'expo-notifications';
import CalendarView from '../components/DateSelectorCalendar'; 
import { 
    auth, 
    getUserProfile, 
    toggleMedicationIntake, 
    getMedicationIntakesForDay
} from '../services/firebaseService';

// ===== CONFIGURACIÓN DE NOTIFICACIONES =====
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowBanner: true,  // ✅ Reemplaza shouldShowAlert
        shouldPlaySound: true,
        shouldSetBadge: true,
    }),
});

// ===== FUNCIONES DE UTILIDAD =====
const getTodayMidnight = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0); 
    return today;
};

const getFormattedDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

// 🧪 PARA PRUEBAS: Cambia estos horarios a minutos adelante de la hora actual
// Ejemplo: Si son las 23:15, pon ['23:16', '23:17', '23:18']
const FIXED_INTAKE_TIMES = ['23:16', '23:17', '23:18']; // ← CAMBIA AQUÍ PARA PROBAR

// Horarios normales (descomenta cuando termines de probar):
// const FIXED_INTAKE_TIMES = ['06:00', '14:00', '22:00']; 

// ===== FUNCIÓN PARA SOLICITAR PERMISOS =====
const requestNotificationPermissions = async () => {
    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
            name: 'default',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
        });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }

    if (finalStatus !== 'granted') {
        Alert.alert('Permiso Denegado', 'Necesitas habilitar notificaciones para recibir recordatorios.');
        return false;
    }
    
    return true;
};

// ===== FUNCIÓN PARA PROGRAMAR NOTIFICACIONES (COMO EN TU CÓDIGO ORIGINAL) =====
const scheduleMedicationNotifications = async (medications) => {
    try {
        const hasPermission = await requestNotificationPermissions();
        if (!hasPermission) {
            console.log('❌ Sin permisos de notificaciones');
            return [];
        }

        // ✅ SOLO CANCELAR NOTIFICACIONES DE MEDICAMENTOS (no las motivacionales)
        const allScheduled = await Notifications.getAllScheduledNotificationsAsync();
        for (const notification of allScheduled) {
            if (notification.content?.data?.medicationName) {
                await Notifications.cancelScheduledNotificationAsync(notification.identifier);
            }
        }
        console.log('🗑️ Notificaciones de medicamentos previas canceladas (motivacionales intactas)');

        const notificationIds = [];
        const daysToSchedule = 30; // Programar para los próximos 30 días

        for (let day = 0; day < daysToSchedule; day++) {
            for (const timeStr of FIXED_INTAKE_TIMES) {
                const [hour, minute] = timeStr.split(':').map(Number);
                
                for (const medName of medications) {
                    // Crear fecha de trigger específica
                    const triggerDate = new Date();
                    triggerDate.setDate(triggerDate.getDate() + day);
                    triggerDate.setHours(hour, minute, 0, 0);
                    
                    // Solo programar si es en el futuro
                    if (triggerDate > new Date()) {
                        try {
                            const notificationId = await Notifications.scheduleNotificationAsync({
                                content: {
                                    title: `💊 Recordatorio de Medicamento`,
                                    body: `Es hora de tomar: ${medName}`,
                                    sound: true,
                                    priority: 'high',
                                    data: { 
                                        medicationName: medName,
                                        scheduledTime: timeStr,
                                        date: triggerDate.toISOString()
                                    },
                                },
                                trigger: { type: 'date', date: triggerDate }, // ✅ Formato correcto sin warnings
                            });
                            
                            notificationIds.push(notificationId);
                        } catch (error) {
                            console.error(`Error programando ${medName} el ${triggerDate}:`, error);
                        }
                    }
                }
            }
        }

        console.log(`✅ ${notificationIds.length} notificaciones programadas para ${medications.length} medicamentos`);
        return notificationIds;
        
    } catch (error) {
        console.error('❌ Error al programar notificaciones:', error);
        Alert.alert('Error', 'No se pudieron programar los recordatorios');
        return [];
    }
};

// ===== COMPONENTE PRINCIPAL =====
export default function MedicationTrackerScreen() {
    const [loading, setLoading] = useState(true);
    const [medications, setMedications] = useState([]); 
    const [dailyIntakes, setDailyIntakes] = useState({}); 
    const [currentDate, setCurrentDate] = useState(getTodayMidnight()); 
    const [notificationsScheduled, setNotificationsScheduled] = useState(false);
    
    const formattedDate = getFormattedDate(currentDate);

    // ===== EFECTO: CARGAR DATOS Y PROGRAMAR NOTIFICACIONES =====
    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            const userId = auth.currentUser?.uid;
            if (!userId) {
                setLoading(false);
                return;
            }

            try {
                // Cargar medicamentos del perfil
                if (medications.length === 0) {
                    const profile = await getUserProfile(userId);
                    if (profile && profile.medicacionVIH) {
                        const activeMeds = Object.keys(profile.medicacionVIH)
                            .filter(key => profile.medicacionVIH[key] === true);
                        setMedications(activeMeds);
                        
                        // ✅ PROGRAMAR NOTIFICACIONES AUTOMÁTICAMENTE
                        if (activeMeds.length > 0 && !notificationsScheduled) {
                            console.log('📅 Programando notificaciones para medicamentos...');
                            const ids = await scheduleMedicationNotifications(activeMeds);
                            if (ids.length > 0) {
                                setNotificationsScheduled(true);
                                // Opcional: mostrar confirmación
                                setTimeout(() => {
                                    Alert.alert(
                                        '✅ Recordatorios Activados',
                                        `Se programaron ${ids.length} recordatorios para tus medicamentos.\n\nRecibirás notificaciones a las:\n• ${FIXED_INTAKE_TIMES[0]}\n• ${FIXED_INTAKE_TIMES[1]}\n• ${FIXED_INTAKE_TIMES[2]}`,
                                        [{ text: 'Entendido' }]
                                    );
                                }, 1000);
                            }
                        }
                    }
                }
                
                // Cargar tomas del día
                const intakes = await getMedicationIntakesForDay(userId, formattedDate);
                setDailyIntakes(intakes);
                
            } catch (error) {
                console.error("Error al cargar datos de seguimiento:", error);
                Alert.alert('Error de Carga', 'No se pudieron obtener los datos de medicación.');
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [formattedDate, medications.length]); 

    // ===== PROGRAMAR INTAKES =====
    const scheduledIntakes = useMemo(() => {
        const schedule = [];
        if (medications.length === 0) return [];
        
        FIXED_INTAKE_TIMES.forEach(time => {
            medications.forEach(medName => {
                const currentIntake = dailyIntakes[time]?.[medName];
                
                schedule.push({
                    key: `${time}-${medName}`,
                    time: time,
                    name: medName,
                    isTaken: currentIntake?.tomado || false,
                    horaReal: currentIntake?.horaReal || null,
                });
            });
        });
        return schedule.sort((a, b) => a.time.localeCompare(b.time));
    }, [medications, dailyIntakes]); 

    // ===== TOGGLE INTAKE =====
    const handleToggleIntake = async (intake) => {
        const userId = auth.currentUser?.uid;
        if (!userId) return;

        const newStatus = !intake.isTaken;

        try {
            await toggleMedicationIntake(
                userId, 
                formattedDate, 
                intake.time, 
                intake.name, 
                newStatus
            );
            
            setDailyIntakes(prev => {
                const newDailyIntakes = { ...prev };
                if (!newDailyIntakes[intake.time]) {
                    newDailyIntakes[intake.time] = {};
                }
                newDailyIntakes[intake.time][intake.name] = {
                    tomado: newStatus,
                    horaReal: newStatus ? new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }) : null,
                    medicamentoNombre: intake.name,
                };
                return newDailyIntakes;
            });
            
            const actionText = newStatus ? 'Tomada' : 'Desmarcada';
            Alert.alert('¡Éxito!', `${intake.name} fue marcado como ${actionText}.`);

        } catch (error) {
            console.error("Error al guardar toma:", error);
            Alert.alert('Error', 'No se pudo guardar el estado de la toma.');
        }
    };
    
    // ===== CAMBIAR FECHA =====
    const changeDate = (days) => {
        const newDate = new Date(currentDate);
        newDate.setDate(newDate.getDate() + days);
        newDate.setHours(0, 0, 0, 0); 
        setCurrentDate(newDate);
    };

    const handleCalendarDateChange = (date) => {
        const newDate = new Date(date);
        newDate.setHours(0, 0, 0, 0); 
        setCurrentDate(newDate);
    };

    // ===== REPROGRAMAR NOTIFICACIONES (BOTÓN MANUAL) =====
    const handleReprogramNotifications = async () => {
        if (medications.length === 0) {
            Alert.alert('Sin Medicamentos', 'No hay medicamentos para programar recordatorios.');
            return;
        }

        Alert.alert(
            '🔄 Reprogramar Recordatorios',
            '¿Deseas reprogramar todos los recordatorios de medicamentos?',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Reprogramar',
                    onPress: async () => {
                        const ids = await scheduleMedicationNotifications(medications);
                        if (ids.length > 0) {
                            Alert.alert(
                                '✅ Completado',
                                `Se reprogramaron ${ids.length} recordatorios para los próximos 30 días.`
                            );
                        }
                    }
                }
            ]
        );
    };

    // ===== RENDERS =====
    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#3498db" />
                <Text style={styles.loadingText}>Cargando seguimiento...</Text>
            </View>
        );
    }
    
    if (medications.length === 0) {
        return (
            <View style={styles.emptyContainer}>
                <Text style={styles.emptyTitle}>¡Atención!</Text>
                <Text style={styles.emptyText}>
                    No tienes medicamentos ARV seleccionados en tu perfil. 
                    Por favor, ve a la sección de perfil y marca las pastillas que tomas.
                </Text>
            </View>
        );
    }

    return (
        <View style={styles.screenContainer}>
            <View style={styles.header}>
                <Text style={styles.mainTitle}>💊 Seguimiento Diario</Text>
                {notificationsScheduled && (
                    <TouchableOpacity 
                        style={styles.notificationBadge}
                        onPress={handleReprogramNotifications}
                    >
                        <Text style={styles.notificationBadgeText}>🔔 Recordatorios Activos</Text>
                    </TouchableOpacity>
                )}
            </View>

            <CalendarView
                currentDate={currentDate}
                onDateChange={handleCalendarDateChange}
                isVisible={true}
                onClose={() => {}} 
            />
            
            <ScrollView style={styles.listContainer}>
                <View style={styles.dateInfoContainer}>
                     <Text style={styles.listTitle}>
                         Tomas para el día: 
                         <Text style={{color: '#3498db', fontWeight: 'bold'}}>
                             {currentDate.toLocaleDateString('es-MX', { weekday: 'long', month: 'long', day: 'numeric' })}
                         </Text>
                     </Text>
                    <View style={styles.horizontalNav}>
                        <TouchableOpacity onPress={() => changeDate(-1)} style={styles.dateButton}>
                            <Text style={styles.dateButtonText}>← Anterior</Text>
                        </TouchableOpacity>
                        <TouchableOpacity 
                            onPress={() => changeDate(1)} 
                            style={styles.dateButton}
                            disabled={formattedDate === getFormattedDate(getTodayMidnight())}
                        >
                            <Text style={[
                                styles.dateButtonText,
                                formattedDate === getFormattedDate(getTodayMidnight()) && styles.dateButtonTextDisabled
                            ]}>Siguiente →</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {scheduledIntakes.map((intake) => (
                    <TouchableOpacity 
                        key={intake.key} 
                        style={[styles.intakeCard, intake.isTaken && styles.intakeCardTaken]}
                        onPress={() => handleToggleIntake(intake)}
                    >
                        <View style={styles.intakeTimeContainer}>
                            <Text style={styles.intakeTime}>
                                {intake.time}
                            </Text>
                            <Text style={styles.intakeName}>{intake.name}</Text>
                        </View>

                        <View style={[styles.statusBadge, intake.isTaken ? styles.statusTaken : styles.statusPending]}>
                            <Text style={[styles.statusText, intake.isTaken ? styles.statusTextTaken : styles.statusTextPending]}>
                                {intake.isTaken ? '✅ Tomado' : '⏳ Pendiente'}
                            </Text>
                             <Text style={styles.realTimeText}>
                                {intake.isTaken ? (intake.horaReal || 'Hora no registrada') : 'Toca para confirmar'}
                            </Text>
                        </View>
                    </TouchableOpacity>
                ))}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    screenContainer: {
        flex: 1,
        backgroundColor: '#f5f5f5',
        padding: 10, 
    },
    header: {
        alignItems: 'center',
        marginBottom: 10,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f5f5f5',
    },
    loadingText: {
        marginTop: 10,
        fontSize: 16,
        color: '#3498db',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
        backgroundColor: '#f5f5f5',
    },
    emptyTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#e74c3c',
        marginBottom: 10,
    },
    emptyText: {
        fontSize: 16,
        color: '#7f8c8d',
        textAlign: 'center',
    },
    mainTitle: {
        fontSize: 26,
        fontWeight: 'bold',
        color: '#2c3e50',
        textAlign: 'center',
    },
    notificationBadge: {
        backgroundColor: '#27ae60',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        marginTop: 5,
    },
    notificationBadgeText: {
        color: 'white',
        fontSize: 12,
        fontWeight: 'bold',
    },
    listContainer: {
        flex: 1,
        marginTop: 10, 
        paddingHorizontal: 10, 
    },
    dateInfoContainer: {
        marginBottom: 10,
        paddingTop: 5,
        borderTopWidth: 1,
        borderTopColor: '#e0e0e0',
    },
    horizontalNav: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    listTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#34495e',
        marginBottom: 10,
    },
    dateButton: {
        paddingVertical: 5,
        paddingHorizontal: 10,
    },
    dateButtonText: {
        fontSize: 14,
        color: '#3498db',
        fontWeight: 'bold',
    },
    dateButtonTextDisabled: {
        color: '#bdc3c7',
    },
    intakeCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        borderRadius: 12,
        padding: 15,
        marginBottom: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 3,
        elevation: 2,
        borderLeftWidth: 5,
        borderLeftColor: '#f39c12',
    },
    intakeCardTaken: {
        borderLeftColor: '#2ecc77',
    },
    intakeTimeContainer: {
        flex: 1,
        marginRight: 15,
    },
    intakeTime: {
        fontSize: 20,
        fontWeight: '800',
        color: '#2c3e50',
    },
    intakeName: {
        fontSize: 15,
        color: '#7f8c8d',
        marginTop: 2,
        textTransform: 'capitalize',
    },
    statusBadge: {
        alignItems: 'flex-end',
    },
    statusText: {
        fontWeight: 'bold',
        fontSize: 14,
    },
    statusTextTaken: {
        color: '#2ecc77',
    },
    statusTextPending: {
        color: '#f39c12',
    },
    realTimeText: {
        fontSize: 11,
        color: '#95a5a6',
        marginTop: 2,
    },
});