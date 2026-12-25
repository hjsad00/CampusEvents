export const environment = {
  production: true,
  apiUrl: 'http://localhost:8088',
  useDevProxy: true,
  keycloak: {
    url: 'http://localhost:8080',
    realm: 'CampusEvents',
    clientId: 'campusevents-frontend',
  },
};
