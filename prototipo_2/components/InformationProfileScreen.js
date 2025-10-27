// screens/InformationProfileScreen.js
import React, { useState, useEffect } from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    TextInput, 
    TouchableOpacity, 
    ScrollView, 
    ActivityIndicator, 
    Alert,
    // 💡 Importamos Modal
    Modal, 
} from 'react-native';
import { auth, getUserProfile, updateUserProfile } from '../services/firebaseService';

// Componente reutilizable para Sí/No (Mantenido)
const YesNoSelector = ({ label, value, onSelect }) => (
    <View style={styles.yesNoContainer}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.yesNoButtons}>
            <TouchableOpacity
                style={[styles.yesNoButton, value === true && styles.yesNoButtonSelected]}
                onPress={() => onSelect(true)}
            >
                <Text style={[styles.yesNoText, value === true && styles.yesNoTextSelected]}>Sí</Text>
            </TouchableOpacity>
            <TouchableOpacity
                style={[styles.yesNoButton, value === false && styles.yesNoButtonSelected]}
                onPress={() => onSelect(false)}
            >
                <Text style={[styles.yesNoText, value === false && styles.yesNoTextSelected]}>No</Text>
            </TouchableOpacity>
        </View>
    </View>
);

const CustomDropdown = ({ label, value, options, onSelect }) => {
    const [modalVisible, setModalVisible] = useState(false);

    const handleSelect = (option) => {
        onSelect(option);
        setModalVisible(false);
    };

    return (
        <View style={styles.dropdownContainer}>
            <Text style={styles.label}>{label}</Text>
            {/* Botón que abre el Modal */}
            <TouchableOpacity 
                style={styles.dropdownButton}
                onPress={() => setModalVisible(true)}
            >
                <Text style={value ? styles.dropdownText : styles.dropdownPlaceholder}>
                    {value || `Selecciona tu ${label.toLowerCase()}`}
                </Text>
                <Text style={styles.dropdownArrow}>▼</Text>
            </TouchableOpacity>

            {/* Modal que contiene las opciones */}
            <Modal
                animationType="fade"
                transparent={true}
                visible={modalVisible}
                onRequestClose={() => setModalVisible(false)}
            >
                {/* Overlay para cerrar al tocar fuera */}
                <TouchableOpacity 
                    style={styles.modalOverlay} 
                    activeOpacity={1}
                    onPressOut={() => setModalVisible(false)}
                >
                    <View style={styles.modalContent}>
                        <ScrollView style={styles.optionsScrollView}>
                            {options.map((option) => (
                                <TouchableOpacity
                                    key={option}
                                    style={[styles.optionItem, value === option && styles.optionItemSelected]}
                                    onPress={() => handleSelect(option)}
                                >
                                    <Text style={[styles.optionText, value === option && styles.optionTextSelected]}>
                                        {option}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                        <TouchableOpacity 
                            style={styles.modalCloseButton} 
                            onPress={() => setModalVisible(false)}
                        >
                            <Text style={styles.modalCloseButtonText}>Cerrar</Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>
        </View>
    );
};


export default function InformationProfileScreen() {
    // 💡 Listas de opciones
    const generos = ['Masculino', 'Femenino', 'No Binario', 'Prefiero no decir'];
    const escolaridades = ['Primaria', 'Secundaria', 'Preparatoria', 'Carrera Técnica', 'Licenciatura', 'Posgrado'];
    const tiposUsuario = ['Usuario A', 'Usuario B'];

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // --- Datos personales ---
    const [nombre, setNombre] = useState('');
    const [genero, setGenero] = useState('');
    const [anoNacimiento, setAnoNacimiento] = useState('');
    const [escolaridad, setEscolaridad] = useState('');
    const [paisOrigen, setPaisOrigen] = useState('');
    const [anosRadicandoBC, setAnosRadicandoBC] = useState('');
    const [tipoUsuario, setTipoUsuario] = useState('');
    
// ... (resto del estado y lógica sin cambios)

    // --- Condiciones médicas ---
    const [condiciones, setCondiciones] = useState({
        pruebaVIH: null,
        hipercolesterolemia: null,
        hipertrigliceridemia: null,
        diabetes: null,
        hipertension: null,
        otraCondicionSalud: null,
    });

    // --- Medicamentos ---
    const [medicacionVIH, setMedicacionVIH] = useState({
        efavirenz: false,
        doravirina: false,
        bictegravir: false,
        dolutegravir: false,
        raltegravir: false,
        darunavir: false,
    });

    const [docId, setDocId] = useState(null);
    const userId = auth.currentUser?.uid;

    // -------------------------------------------------------
    // Cargar datos del perfil desde Firestore (sin cambios)
    // -------------------------------------------------------
    useEffect(() => {
        const fetchProfile = async () => {
            if (!userId) return setLoading(false);
            try {
                const profile = await getUserProfile(userId);
                if (profile) {
                    setDocId(profile.id);
                    setNombre(profile.nombre || '');
                    // Aseguramos que el valor cargado esté en el estado
                    setGenero(profile.genero || '');
                    setAnoNacimiento(profile.anoNacimiento != null ? String(profile.anoNacimiento) : '');
                    // Aseguramos que el valor cargado esté en el estado
                    setEscolaridad(profile.escolaridad || '');
                    setPaisOrigen(profile.paisOrigen || '');
                    setAnosRadicandoBC(profile.anosRadicandoBC != null ? String(profile.anosRadicandoBC) : '');
                    setCondiciones(profile.condiciones || {});
                    setMedicacionVIH(profile.medicacionVIH || {});
                }
            } catch (error) {
                console.error("Error cargando perfil:", error);
                Alert.alert("Error", "No se pudo cargar la información del perfil.");
            } finally {
                setLoading(false);
            }
        };

        fetchProfile();
    }, [userId]);

    // -------------------------------------------------------
    // Guardar perfil actualizado (sin cambios relevantes)
    // -------------------------------------------------------
    const handleSave = async () => {
        if (saving) return;
        setSaving(true);
        try {
            if (!userId || !docId) throw new Error("Usuario no autenticado o documento no encontrado.");

            const data = {
                nombre: nombre.trim(),
                genero, // Usa el valor del estado (seleccionado por el CustomDropdown)
                anoNacimiento: parseInt(anoNacimiento) || null,
                escolaridad, // Usa el valor del estado (seleccionado por el CustomDropdown)
                paisOrigen: paisOrigen.trim(),
                anosRadicandoBC: parseInt(anosRadicandoBC) || 0,
                condiciones,
                medicacionVIH,
            };

            // 🔹 Sanitizar los datos antes de subirlos a Firebase
            const sanitizedPerfil = Object.fromEntries(
                Object.entries(data).map(([k, v]) => {
                    if (v && typeof v === 'object' && !Array.isArray(v)) return [k, v];
                    if (v == null) return [k, ''];
                    return [k, String(v)];
                })
            );

            console.log("✅ Datos sanitizados que se guardarán:", sanitizedPerfil);

            await updateUserProfile(userId, docId, sanitizedPerfil);
            Alert.alert("✅ Guardado", "Tu información ha sido actualizada correctamente.");
        } catch (error) {
            console.error("Error guardando perfil:", error);
            Alert.alert("Error", "No se pudo guardar la información.");
        } finally {
            setSaving(false);
        }
    };

    // -------------------------------------------------------
    // UI
    // -------------------------------------------------------
    if (loading) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color="#3498db" />
                <Text style={{ marginTop: 10 }}>Cargando perfil...</Text>
            </View>
        );
    }

    return (
        <ScrollView style={styles.container}>
            <Text style={styles.title}>👤 Información del Perfil</Text>

            {/* DATOS PERSONALES */}
            <Text style={styles.sectionTitle}>Datos Personales</Text>
            <Text style={styles.label}>Nombre</Text>
            <TextInput style={styles.input} value={nombre} onChangeText={setNombre} />

            <CustomDropdown
    label="Tipo de Usuario"
    value={tipoUsuario}
    options={tiposUsuario}
    onSelect={setTipoUsuario}
/>

            <CustomDropdown
                label="Género"
                value={genero}
                options={generos}
                onSelect={setGenero}
            />

            <Text style={styles.label}>Año de nacimiento</Text>
            <TextInput style={styles.input} value={anoNacimiento} onChangeText={setAnoNacimiento} keyboardType="numeric" />

            {/* 🔽 USANDO CUSTOMDROPDOWN para Escolaridad */}
            <CustomDropdown
                label="Escolaridad"
                value={escolaridad}
                options={escolaridades}
                onSelect={setEscolaridad}
            />

            <Text style={styles.label}>País de origen</Text>
            <TextInput style={styles.input} value={paisOrigen} onChangeText={setPaisOrigen} />

            <Text style={styles.label}>Años radicando en Baja California</Text>
            <TextInput style={styles.input} value={anosRadicandoBC} onChangeText={setAnosRadicandoBC} keyboardType="numeric" />

            <View style={styles.divider} />

            {/* CONDICIONES MÉDICAS */}
            <Text style={styles.sectionTitle}>Condiciones Médicas</Text>
            {Object.keys(condiciones).map((key) => (
                <YesNoSelector
                    key={key}
                    label={key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                    value={condiciones[key]}
                    onSelect={(val) => setCondiciones(prev => ({ ...prev, [key]: val }))}
                />
            ))}

            <View style={styles.divider} />

            {/* MEDICAMENTOS */}
            <Text style={styles.sectionTitle}>💊 Medicamentos ARV</Text>
            {Object.keys(medicacionVIH).map((med) => (
                <TouchableOpacity
                    key={med}
                    style={styles.medicationToggle}
                    onPress={() => setMedicacionVIH(prev => ({ ...prev, [med]: !prev[med] }))}
                >
                    <Text style={styles.medicationText}>{med}</Text>
                    <View style={[styles.checkbox, medicacionVIH[med] && styles.checkboxActive]}>
                        {medicacionVIH[med] && <Text style={styles.checkMark}>✓</Text>}
                    </View>
                </TouchableOpacity>
            ))}

            <TouchableOpacity
                style={[styles.saveButton, saving && { opacity: 0.7 }]}
                onPress={handleSave}
                disabled={saving}
            >
                {saving ? (
                    <ActivityIndicator color="#fff" />
                ) : (
                    <Text style={styles.saveButtonText}>Guardar Cambios</Text>
                )}
            </TouchableOpacity>
        </ScrollView>
    );
}

// -------------------------------------------------------
// ESTILOS (Añadimos estilos para el CustomDropdown/Modal)
// -------------------------------------------------------
const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8f9fa', padding: 20 },
    centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    title: { fontSize: 22, fontWeight: 'bold', marginBottom: 15, textAlign: 'center', color: '#2c3e50' },
    sectionTitle: { fontSize: 18, fontWeight: '600', marginTop: 20, marginBottom: 8, color: '#34495e' },
    label: { fontSize: 14, marginBottom: 5, color: '#555' },
    input: {
        borderWidth: 1, borderColor: '#ccc', borderRadius: 10,
        padding: 10, marginBottom: 10, backgroundColor: '#fff'
    },
    divider: { borderBottomWidth: 1, borderBottomColor: '#ddd', marginVertical: 20 },
    
    // 💡 ESTILOS NUEVOS PARA CUSTOM DROPDOWN
    dropdownContainer: { marginBottom: 10 },
    dropdownButton: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderWidth: 1, 
        borderColor: '#ccc', 
        borderRadius: 10,
        padding: 10, 
        backgroundColor: '#fff'
    },
    dropdownText: { fontSize: 16, color: '#000' },
    dropdownPlaceholder: { fontSize: 16, color: '#999' },
    dropdownArrow: { fontSize: 16, color: '#555' },
    
    // 💡 ESTILOS PARA MODAL
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalContent: {
        width: '80%',
        maxHeight: '60%',
        backgroundColor: '#fff',
        borderRadius: 15,
        padding: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
    },
    optionsScrollView: {
        maxHeight: 300, 
    },
    optionItem: {
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    optionItemSelected: {
        backgroundColor: '#e7f3ff', // Fondo suave para la opción seleccionada
    },
    optionText: {
        fontSize: 16,
        color: '#333',
    },
    optionTextSelected: {
        fontWeight: 'bold',
        color: '#3498db',
    },
    modalCloseButton: {
        backgroundColor: '#e74c3c',
        padding: 12,
        borderRadius: 10,
        marginTop: 10,
        alignItems: 'center',
    },
    modalCloseButtonText: {
        color: '#fff',
        fontWeight: 'bold',
    },

    // ... (rest of the existing styles)
    yesNoContainer: { marginBottom: 10 },
    yesNoButtons: { flexDirection: 'row', marginTop: 5 },
    yesNoButton: { flex: 1, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 8, alignItems: 'center', marginHorizontal: 5 },
    yesNoButtonSelected: { backgroundColor: '#3498db', borderColor: '#2980b9' },
    yesNoText: { color: '#333' },
    yesNoTextSelected: { color: '#fff', fontWeight: 'bold' },
    medicationToggle: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        backgroundColor: '#fff', borderWidth: 1, borderColor: '#ccc', borderRadius: 10,
        padding: 10, marginBottom: 8
    },
    medicationText: { fontSize: 15, color: '#2c3e50' },
    checkbox: {
        width: 24, height: 24, borderRadius: 6, borderWidth: 2,
        borderColor: '#ccc', alignItems: 'center', justifyContent: 'center'
    },
    checkboxActive: { backgroundColor: '#27ae60', borderColor: '#27ae60' },
    checkMark: { color: '#fff', fontWeight: 'bold' },
    saveButton: { backgroundColor: '#3498db', padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 20 },
    saveButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});