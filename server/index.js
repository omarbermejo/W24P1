require("dotenv").config();
const express = require("express");
const axios = require("axios");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000; //usa el puerto para  que me diga el sistema

app.use(cors());
app.use(express.json()); //prepara al servidor para entender datos en formato JSON que le envíen

app.get("/api/weather", async (req, res) => {
  //cuando alñguien pida informacion Get
  const { city } = req.query; //linea clave para ver que escribio el usuario y extrae el nombre de la ciudasd de la consulta

  // -- validaciones
  if (!city) {
    return res.status(400).json({ message: "El campo ciudad es obligatorio." });
  }

  const cleanCity = city.trim(); // Elimina espacios en blanco innecesarios al inicio y final

  if (cleanCity.length < 2) {
    return res
      .status(400)
      .json({
        message: "El nombre de la ciudad debe tener al menos 2 caracteres.",
      });
  }
  //se hace la peticion a la api externa
  try {
    const response = await axios.get(
      `https://api.openweathermap.org/data/2.5/weather`,
      {
        //se realiza una llamada asincrona
        params: {
          q: cleanCity,
          appid: process.env.WEATHER_API_KEY,
          units: "metric", //para recibir los grados en celsius
          lang: "es", //paa en español
        },
      }
    );

    const data = response.data; // Extrae la data pura de la respuesta de la API

    //cálculo la  hora local, aqui La api da el tiempo en utcc y el desplazamiento que vendria siendo el timezone en segundos.
    const localTime = new Date((data.dt + data.timezone) * 1000)
      .toUTCString()
      .replace(" GMT", ""); //JavaScript maneja las fechas en milisegundos
    // Formateamos la  hora de amanecer y atardecer extrae los caracteres= hh/mm
    const sunriseTime = new Date((data.sys.sunrise + data.timezone) * 1000)
      .toUTCString()
      .slice(17, 22);
    const sunsetTime = new Date((data.sys.sunset + data.timezone) * 1000)
      .toUTCString()
      .slice(17, 22);

    //creo un objeto limpio para enviar al front end
    const weatherData = {
      city: data.name,
      country: data.sys.country,

      // hora y aterdecer
      localTime: localTime,
      sunrise: sunriseTime,
      sunset: sunsetTime,

      // temperatura ya redondeados
      temperature: Math.round(data.main.temp),
      feels_like: Math.round(data.main.feels_like),
      temp_min: Math.round(data.main.temp_min),
      temp_max: Math.round(data.main.temp_max),

      //esto regresa como una descripcion
      conditionText: data.weather[0].description,

      humidity: data.main.humidity, // humedad directa
      pressure: data.main.pressure, // presión directa
      visibility: (data.visibility / 1000).toFixed(1),

      // datos del viento
      wind: {
        //estructura anidada
        speed: data.wind.speed, //velocidad
        deg: data.wind.deg, //direccion
      },
    };

    res.json(weatherData); /*tomo ese objeto yb lo regreso al front y envio 
     la respuesta final al formato json */
  } catch (error) {
    if (error.response) {
      return res
        .status(error.response.status)
        .json({ message: "Ciudad no encontrada." });
    }
    //error interno del servidor
    res.status(500).json({ message: "Error interno del servidor" });
  }
});

app.listen(PORT, () => {
  //esto lo mantiene vivo como un servicio.
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
