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
} from 'react-native';
// El componente DateSelectorCalendar ahora se llamará CalendarView para que no confunda con la librería
import CalendarView from '../components/DateSelectorCalendar'; 
import { 
    auth, 
    getUserProfile, 
    toggleMedicationIntake, 
    getMedicationIntakesForDay
} from '../services/firebaseService';

// Función para obtener la fecha de hoy, reseteada a medianoche local.
const getTodayMidnight = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0); 
    return today;
};

// Función para formatear YYYY-MM-DD (usando la hora local)
const getFormattedDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const FIXED_INTAKE_TIMES = ['06:00', '14:00', '22:00']; 

export default function MedicationTrackerScreen() {
    const [loading, setLoading] = useState(true);
    const [medications, setMedications] = useState([]); 
    const [dailyIntakes, setDailyIntakes] = useState({}); 
    const [currentDate, setCurrentDate] = useState(getTodayMidnight()); 
    const formattedDate = getFormattedDate(currentDate);
    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            const userId = auth.currentUser?.uid;
            if (!userId) {
                setLoading(false);
                return;
            }

            try {
                if (medications.length === 0) {
                    const profile = await getUserProfile(userId);
                    if (profile && profile.medicacionVIH) {
                        const activeMeds = Object.keys(profile.medicacionVIH)
                            .filter(key => profile.medicacionVIH[key] === true);
                        setMedications(activeMeds);
                    }
                }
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
            <Text style={styles.mainTitle}>💊 Seguimiento Diario</Text>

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
        marginBottom: 15,
        textAlign: 'center',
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
    // --- ESTILOS DE TARJETA DE MEDICAMENTO MINIMALISTA ---
    intakeCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff', // Fondo blanco limpio
        borderRadius: 12, // Bordes más suaves
        padding: 15,
        marginBottom: 10,
        // Sombra suave para un efecto de elevación (minimalista)
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 3,
        elevation: 2,
        borderLeftWidth: 5, // Barra de estado
        borderLeftColor: '#f39c12', // Color Pendiente
    },
    intakeCardTaken: {
        borderLeftColor: '#2ecc77', // Color Tomado (Verde vibrante)
    },
    intakeTimeContainer: {
        flex: 1,
        marginRight: 15,
    },
    intakeTime: {
        fontSize: 20,
        fontWeight: '800', // Más grueso para enfatizar la hora
        color: '#2c3e50',
    },
    intakeName: {
        fontSize: 15,
        color: '#7f8c8d',
        marginTop: 2,
        textTransform: 'capitalize', // Se ve más limpio
    },
    statusBadge: {
        alignItems: 'flex-end',
    },
    statusText: {
        fontWeight: 'bold',
        fontSize: 14,
    },
    statusTextTaken: {
        color: '#2ecc77', // Verde
    },
    statusTextPending: {
        color: '#f39c12', // Naranja/Amarillo
    },
    realTimeText: {
        fontSize: 11,
        color: '#95a5a6', // Gris suave
        marginTop: 2,
    },
});