// components/DateSelectorCalendar.js
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Calendar } from 'react-native-calendars';

export default function CalendarView({ currentDate, onDateChange }) {
    const getFormattedDateString = (date) => date.toISOString().split('T')[0];
    
    // Usamos el string formateado de la fecha actual para el marcado y centrado
    const initialDateString = getFormattedDateString(currentDate);

    return (
        <View style={styles.container}>
            <Calendar
                // Centra el calendario en la fecha que le pasamos
                current={initialDateString}
                
                // Cuando el usuario presiona un día
                onDayPress={(day) => {
                    // La librería te da un objeto con dateString (e.g., '2025-10-25')
                    const newDate = new Date(day.dateString); 
                    // Llamamos al manejador de cambio de fecha con el nuevo objeto Date.
                    onDateChange(newDate); 
                }}
                
                // Marcado de la fecha seleccionada
                markedDates={{
                    [initialDateString]: { 
                        selected: true, 
                        selectedColor: '#3498db',
                        disableTouchEvent: false // Permitir volver a tocar el día actual
                    }
                }}
                
                // Estilos
                theme={{
                    todayTextColor: '#e74c3c',
                    arrowColor: '#3498db',
                    selectedDayBackgroundColor: '#3498db',
                    selectedDayTextColor: '#ffffff',
                    textDayFontSize: 16,
                    textMonthFontSize: 18,
                    textDayHeaderFontSize: 14,
                    // Asegura que los días de otros meses se vean discretos
                    textDisabledColor: '#d9e1e8', 
                }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: 'white',
        borderRadius: 10, // Suaviza las esquinas
        marginBottom: 15,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3.84,
    },
});