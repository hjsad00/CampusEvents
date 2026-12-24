FROM eclipse-temurin:17
EXPOSE 8083
ADD target/event-service-0.0.1-SNAPSHOT.jar event-service.jar
ENTRYPOINT ["java", "-jar", "event-service.jar"]
