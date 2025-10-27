// screens/CompleteProfileScreen.js
import React, { useState } from 'react';
import { 
    View, 
    Text, 
    TextInput, 
    TouchableOpacity, 
    StyleSheet, 
    Alert,
    ActivityIndicator,
    ScrollView, 
    Platform 
} from 'react-native';
import { saveUserProfile, auth } from '../services/firebaseService';

import DateTimePicker from '@react-native-community/datetimepicker';

const CURRENT_YEAR = new Date().getFullYear();

// Componente auxiliar para botones de Sí/No
const YesNoSelector = ({ label, value, onSelect, disabled }) => (
    <View style={styles.yesNoContainer}>
        <Text style={styles.label}>{label} *</Text>
        <View style={styles.yesNoButtons}>
            <TouchableOpacity
                style={[
                    styles.yesNoButton,
                    value === true && styles.yesNoButtonSelected,
                    disabled && styles.yesNoButtonDisabled
                ]}
                onPress={() => onSelect(true)}
                disabled={disabled}
            >
                <Text style={[styles.yesNoButtonText, value === true && styles.yesNoButtonTextSelected]}>Sí</Text>
            </TouchableOpacity>
            <TouchableOpacity
                style={[
                    styles.yesNoButton,
                    value === false && styles.yesNoButtonSelected,
                    disabled && styles.yesNoButtonDisabled
                ]}
                onPress={() => onSelect(false)}
                disabled={disabled}
            >
                <Text style={[styles.yesNoButtonText, value === false && styles.yesNoButtonTextSelected]}>No</Text>
            </TouchableOpacity>
        </View>
    </View>
);

// Componente auxiliar para Checkbox de Medicamentos
const MedicationSelector = ({ label, value, onToggle }) => (
    <TouchableOpacity style={styles.medicationItem} onPress={onToggle}>
        <View style={[styles.checkbox, value && styles.checkboxChecked]}>
            {value && <Text style={styles.checkmark}>✓</Text>}
        </View>
        <Text style={styles.medicationLabel}>{label}</Text>
    </TouchableOpacity>
);

export default function CompleteProfileScreen({ onProfileComplete }) {
    // --- ESTADOS DEMOGRÁFICOS ---
    const [nombre, setNombre] = useState('');
    const [genero, setGenero] = useState('');
    const [birthYear, setBirthYear] = useState('');
    const [escolaridad, setEscolaridad] = useState('');
    const [paisOrigen, setPaisOrigen] = useState('');
    const [yearsInBaja, setYearsInBaja] = useState('');
    
    // --- ESTADOS DE CONDICIONES MÉDICAS (true/false/null) ---
    const [pruebaVIH, setPruebaVIH] = useState(null);
    const [hipercolesterolemia, setHipercolesterolemia] = useState(null);
    const [hipertrigliceridemia, setHipertrigliceridemia] = useState(null);
    const [diabetes, setDiabetes] = useState(null);
    const [hipertension, setHipertension] = useState(null);
    const [otraCondicion, setOtraCondicion] = useState(null);
    
    // --- NUEVOS ESTADOS DE MEDICACIÓN ---
    const [efavirenz, setEfavirenz] = useState(false);
    const [doravirina, setDoravirina] = useState(false);
    const [bictegravir, setBictegravir] = useState(false);
    const [dolutegravir, setDolutegravir] = useState(false);
    const [raltegravir, setRaltegravir] = useState(false);
    const [darunavir, setDarunavir] = useState(false);

    // --- ESTADOS DE UI ---
    const [loading, setLoading] = useState(false);
    const [showGenderPicker, setShowGenderPicker] = useState(false);
    const [showSchoolPicker, setShowSchoolPicker] = useState(false);
    const [tipoUsuario, setTipoUsuario] = useState('');
    const [showTipoUsuarioPicker, setShowTipoUsuarioPicker] = useState(false);


    const generos = ['Masculino', 'Femenino', 'No Binario', 'Prefiero no decir'];
    const escolaridades = ['Primaria', 'Secundaria', 'Preparatoria', 'Carrera Técnica', 'Licenciatura', 'Posgrado'];
    const tiposUsuarios = ['Usuario A', 'Usuario B'];
    const calculateAge = (year) => {
        const y = parseInt(year);
        if (isNaN(y) || y > CURRENT_YEAR) return null;
        return CURRENT_YEAR - y;
    };

    const handleSaveProfile = async () => {
        // 1. Validaciones Demográficas
        const age = calculateAge(birthYear);
        if (!nombre.trim() || !genero || !birthYear.trim() || !escolaridad || !paisOrigen.trim() || !yearsInBaja.trim()) {
            Alert.alert('Campos Demográficos Incompletos', 'Por favor, completa todos los campos de la sección "Datos".');
            return;
        }
        if (isNaN(age) || age < 16 || age > 100) {
            Alert.alert('Error de Fecha', 'Ingresa un año de nacimiento válido.');
            return;
        }
        if (isNaN(parseInt(yearsInBaja)) || parseInt(yearsInBaja) < 0) {
            Alert.alert('Error de Años', 'Ingresa un número válido de años en Baja California.');
            return;
        }

        // 2. Validaciones de Condiciones Médicas
        if (pruebaVIH === null || hipercolesterolemia === null || hipertrigliceridemia === null || diabetes === null || hipertension === null || otraCondicion === null) {
            Alert.alert('Condiciones Médicas Incompletas', 'Por favor, responde todas las preguntas de la sección "Condiciones Médicas".');
            return;
        }

        setLoading(true);
        try {
            const userId = auth.currentUser?.uid;
            if (!userId) {
                Alert.alert('Error', 'No se pudo identificar al usuario.');
                return;
            }

            // Objeto de datos completo a guardar
            const profileData = {
                // --- Datos Demográficos ---
                nombre: nombre.trim(),
                genero: genero,
                anoNacimiento: parseInt(birthYear),
                edad: age,
                escolaridad: escolaridad,
                paisOrigen: paisOrigen.trim(),
                anosRadicandoBC: parseInt(yearsInBaja.trim()),
                 tipoUsuario: tipoUsuario, 
                
                // --- Condiciones Médicas ---
                condiciones: {
                    pruebaVIH: pruebaVIH,
                    hipercolesterolemia: hipercolesterolemia,
                    hipertrigliceridemia: hipertrigliceridemia,
                    diabetes: diabetes,
                    hipertension: hipertension,
                    otraCondicionSalud: otraCondicion,
                },

                // --- Medicación (VIH) ---
                medicacionVIH: {
                    efavirenz: efavirenz,
                    doravirina: doravirina,
                    bictegravir: bictegravir,
                    dolutegravir: dolutegravir,
                    raltegravir: raltegravir,
                    darunavir: darunavir,
                }
            };

            // Guardar perfil en Firebase
            await saveUserProfile(userId, profileData);
            
            Alert.alert('¡Éxito!', 'Tu perfil ha sido completado y actualizado.', [
                {
                    text: 'Continuar',
                    onPress: () => {
                        if (onProfileComplete) {
                            onProfileComplete();
                        }
                    }
                }
            ]);
        } catch (error) {
            console.error("Error al guardar perfil:", error);
            Alert.alert('Error', 'No se pudo guardar tu perfil. Inténtalo de nuevo.');
        } finally {
            setLoading(false);
        }
    };

    // Componente auxiliar para simular el Picker
    const CustomPicker = ({ label, value, options, onSelect }) => (
        <View style={{ marginBottom: 15 }}>
            <Text style={styles.label}>{label} *</Text>
            <TouchableOpacity style={styles.pickerButton} onPress={() => onSelect(true)}>
                <Text style={styles.pickerButtonText}>{value || `Selecciona tu ${label.toLowerCase()}`}</Text>
            </TouchableOpacity>
        </View>
    );

    // Componente modal simple para selección
    const PickerModal = ({ visible, options, onSelect, onClose, title, currentValue, setValue }) => (
        <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>{title}</Text>
                <ScrollView style={{ maxHeight: 200, width: '100%' }}>
                    {options.map((option) => (
                        <TouchableOpacity
                            key={option}
                            style={[styles.modalItem, currentValue === option && styles.modalItemSelected]}
                            onPress={() => {
                                setValue(option);
                                onClose();
                            }}
                        >
                            <Text style={styles.modalItemText}>{option}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
                <TouchableOpacity style={styles.modalCloseButton} onPress={onClose}>
                    <Text style={styles.modalCloseButtonText}>Cerrar</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} style={styles.scrollContainer}>
            <View style={styles.container}>
                <View style={styles.content}>
                    <Text style={styles.title}>¡Bienvenido!</Text>
                    <Text style={styles.subtitle}>
                        Completa tu perfil para una mejor experiencia. (Todos los campos son obligatorios)
                    </Text>

                    {/* SECCIÓN 1: DATOS DEMOGRÁFICOS */}
                    <Text style={styles.sectionTitle}>👤 Datos</Text>
                    
                    <Text style={styles.label}>Nombre *</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Tu nombre"
                        value={nombre}
                        onChangeText={setNombre}
                        autoCapitalize="words"
                    />

                    <CustomPicker
                        label="Género"
                        value={genero}
                        options={generos}
                        onSelect={setShowGenderPicker}
                    />
                    <CustomPicker
                        label="Tipo de Usuario"
                        value={tipoUsuario}
                        options={tiposUsuarios}
                        onSelect={setShowTipoUsuarioPicker}
                    />
                    <Text style={styles.label}>Año de Nacimiento * (Ej: 1985)</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Año (YYYY)"
                        value={birthYear}
                        onChangeText={setBirthYear}
                        keyboardType="numeric"
                        maxLength={4}
                    />
                    {birthYear.length === 4 && calculateAge(birthYear) && (
                        <Text style={styles.infoText}>Edad estimada: {calculateAge(birthYear)} años</Text>
                    )}

                    <CustomPicker
                        label="Escolaridad"
                        value={escolaridad}
                        options={escolaridades}
                        onSelect={setShowSchoolPicker}
                    />

                    <Text style={styles.label}>País de Origen *</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Ej: México, Colombia, etc."
                        value={paisOrigen}
                        onChangeText={setPaisOrigen}
                        autoCapitalize="words"
                    />

                    <Text style={styles.label}>Años Radicando en Baja California *</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Número de años"
                        value={yearsInBaja}
                        onChangeText={setYearsInBaja}
                        keyboardType="numeric"
                        maxLength={3}
                    />
                    
                    <View style={styles.divider} />

                    {/* SECCIÓN 2: CONDICIONES MÉDICAS */}
                    <Text style={styles.sectionTitle}>🏥 Condiciones Médicas</Text>
                    
                    <YesNoSelector
                        label="¿Te hiciste la prueba de VIH?"
                        value={pruebaVIH}
                        onSelect={setPruebaVIH}
                    />
                    <YesNoSelector
                        label="Hipercolesterolemia (niveles altos de colesterol total)"
                        value={hipercolesterolemia}
                        onSelect={setHipercolesterolemia}
                    />
                    <YesNoSelector
                        label="Hipertrigliceridemia (niveles altos de triglicéridos)"
                        value={hipertrigliceridemia}
                        onSelect={setHipertrigliceridemia}
                    />
                    <YesNoSelector
                        label="Diabetes (niveles altos de azúcar en la sangre)"
                        value={diabetes}
                        onSelect={setDiabetes}
                    />
                    <YesNoSelector
                        label="Hipertensión (niveles altos de tensión arterial)"
                        value={hipertension}
                        onSelect={setHipertension}
                    />
                    <YesNoSelector
                        label="¿Vives con alguna otra condición de salud?"
                        value={otraCondicion}
                        onSelect={setOtraCondicion}
                    />

                    <View style={styles.divider} />

                    {/* SECCIÓN 3: MEDICACIÓN (VIH) */}
                    <Text style={styles.sectionTitle}>💊 Medicamentos ARV</Text>
                    <Text style={styles.subtitle}>
                        Marca los medicamentos antirretrovirales (ARV) que estás tomando actualmente.
                    </Text>
                    
                    <MedicationSelector label="1. EFV (Efavirenz)" value={efavirenz} onToggle={() => setEfavirenz(!efavirenz)} />
                    <MedicationSelector label="2. Doravirina" value={doravirina} onToggle={() => setDoravirina(!doravirina)} />
                    <MedicationSelector label="3. Bictegravir" value={bictegravir} onToggle={() => setBictegravir(!bictegravir)} />
                    <MedicationSelector label="4. Dolutegravir" value={dolutegravir} onToggle={() => setDolutegravir(!dolutegravir)} />
                    <MedicationSelector label="5. Raltegravir" value={raltegravir} onToggle={() => setRaltegravir(!raltegravir)} />
                    <MedicationSelector label="6. Darunavir" value={darunavir} onToggle={() => setDarunavir(!darunavir)} />

                    {/* Botón Guardar */}
                    <TouchableOpacity 
                        style={[styles.button, loading && styles.buttonDisabled]}
                        onPress={handleSaveProfile}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.buttonText}>Guardar Perfil Completo</Text>
                        )}
                    </TouchableOpacity>
                </View>
            </View>

            {/* Modals de selección */}
            {showGenderPicker && (
                <PickerModal
                    visible={showGenderPicker}
                    options={generos}
                    onSelect={setGenero}
                    onClose={() => setShowGenderPicker(false)}
                    title="Selecciona tu Género"
                    currentValue={genero}
                    setValue={setGenero}
                />
            )}
            {showSchoolPicker && (
                <PickerModal
                    visible={showSchoolPicker}
                    options={escolaridades}
                    onSelect={setEscolaridad}
                    onClose={() => setShowSchoolPicker(false)}
                    title="Selecciona tu Escolaridad"
                    currentValue={escolaridad}
                    setValue={setEscolaridad}
                />
            )}
            {showTipoUsuarioPicker && (
    <PickerModal
        visible={showTipoUsuarioPicker}
        options={tiposUsuarios}
        onSelect={setTipoUsuario}
        onClose={() => setShowTipoUsuarioPicker(false)}
        title="Selecciona tu Tipo de Usuario"
        currentValue={tipoUsuario}
        setValue={setTipoUsuario}
    />
)}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    scrollContainer: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    container: {
        flex: 1,
        padding: 20,
        justifyContent: 'center',
    },
    content: {
        backgroundColor: 'white',
        borderRadius: 15,
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 5,
        elevation: 5,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#3498db',
        textAlign: 'center',
        marginBottom: 10,
    },
    subtitle: {
        fontSize: 14,
        color: '#7f8c8d',
        textAlign: 'center',
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#2c3e50',
        marginTop: 15,
        marginBottom: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#ecf0f1',
        paddingBottom: 5,
    },
    divider: {
        borderBottomColor: '#ecf0f1',
        borderBottomWidth: 1,
        marginVertical: 15,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#2c3e50',
        marginBottom: 8,
        marginTop: 10,
    },
    input: {
        backgroundColor: '#ecf0f1',
        borderRadius: 10,
        padding: 15,
        fontSize: 16,
        marginBottom: 15,
        borderWidth: 1,
        borderColor: '#ddd',
    },
    infoText: {
        fontSize: 12,
        color: '#3498db',
        marginTop: -10,
        marginBottom: 10,
        marginLeft: 5,
    },
    pickerButton: {
        backgroundColor: '#ecf0f1',
        borderRadius: 10,
        padding: 15,
        borderWidth: 1,
        borderColor: '#ddd',
        marginBottom: 15,
    },
    pickerButtonText: {
        fontSize: 16,
        color: '#2c3e50',
    },
    // --- Estilos de Sí/No Selector ---
    yesNoContainer: {
        marginBottom: 10,
    },
    yesNoButtons: {
        flexDirection: 'row',
        justifyContent: 'flex-start',
        gap: 10,
        marginBottom: 5,
    },
    yesNoButton: {
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#ccc',
        backgroundColor: '#f8f8f8',
        minWidth: 80,
        alignItems: 'center',
    },
    yesNoButtonSelected: {
        backgroundColor: '#3498db',
        borderColor: '#2980b9',
    },
    yesNoButtonText: {
        color: '#2c3e50',
        fontWeight: '600',
    },
    yesNoButtonTextSelected: {
        color: 'white',
    },
    yesNoButtonDisabled: {
        opacity: 0.6,
    },
    // --- Estilos de Medication Selector (Checkbox) ---
    medicationItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#ecf0f1',
    },
    checkbox: {
        height: 20,
        width: 20,
        borderRadius: 5,
        borderWidth: 2,
        borderColor: '#3498db',
        marginRight: 10,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'white',
    },
    checkboxChecked: {
        backgroundColor: '#3498db',
        borderColor: '#3498db',
    },
    checkmark: {
        color: 'white',
        fontSize: 12,
        fontWeight: 'bold',
    },
    medicationLabel: {
        fontSize: 16,
        color: '#2c3e50',
    },
    // --- Botón Guardar ---
    button: {
        backgroundColor: '#2ecc71',
        padding: 15,
        borderRadius: 10,
        alignItems: 'center',
        marginTop: 20,
    },
    buttonDisabled: {
        backgroundColor: '#95a5a6',
    },
    buttonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
    },
    // --- Estilos del Modal ---
    modalContainer: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 100,
    },
    modalContent: {
        backgroundColor: 'white',
        borderRadius: 15,
        padding: 20,
        width: '80%',
        alignItems: 'center',
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 15,
        color: '#2c3e50',
    },
    modalItem: {
        padding: 12,
        width: '100%',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: '#ecf0f1',
    },
    modalItemSelected: {
        backgroundColor: '#eaf2f8',
    },
    modalItemText: {
        fontSize: 16,
        color: '#2c3e50',
    },
    modalCloseButton: {
        backgroundColor: '#3498db',
        padding: 10,
        borderRadius: 8,
        marginTop: 15,
        width: '100%',
        alignItems: 'center',
    },
    modalCloseButtonText: {
        color: 'white',
        fontWeight: 'bold',
    },
});