import { StyleSheet } from 'react-native';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },

  titulo: {
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 26,
    textAlign: 'center',
  },

  label: {
    alignSelf: 'flex-start',
    fontWeight: '600',
    marginBottom: 4,
    fontSize: 15,
  },

  input: {
    width: '100%',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    fontSize: 15,
    marginBottom: 14,
  },

  botao: {
    width: '100%',
    paddingVertical: 12,
    borderRadius: 25,
    alignItems: 'center',
    marginBottom: 0, 
    marginTop: 0,    
    elevation: 5,    
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 3,
  },

  botaoTexto: {
    fontWeight: '700',
    fontSize: 15,
  },

  link: {
    fontSize: 12,
    alignSelf: 'center', 
    marginBottom: 0,    
  },

  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 25,
    paddingHorizontal: 10,
    height: 40,
  },

  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
  },

  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
  },

  botaoAba: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingVertical: 6,
  },
});

export default styles;
