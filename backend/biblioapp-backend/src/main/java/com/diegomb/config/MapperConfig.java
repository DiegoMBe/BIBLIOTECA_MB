package com.diegomb.config;

import com.diegomb.dto.LibroDTO;
import com.diegomb.model.Libro;
import org.modelmapper.ModelMapper;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class MapperConfig {

    @Bean
    public ModelMapper defaultMapper() {
        return new ModelMapper();
    }

    @Bean
    public ModelMapper libroMapper() {
        ModelMapper modelMapper = new ModelMapper();
        // ESCRITURA: POST PUT
        modelMapper.createTypeMap(LibroDTO.class, Libro.class)
                //.addMapping(LibroDTO::getNombreCompletoAutor, Libro::setAutor) // Si lo reconoce, no es necesario
                .addMapping(LibroDTO::getFoto, Libro::setFotoUrl)
                ;
        // lectura: GET
        modelMapper.createTypeMap(Libro.class, LibroDTO.class)
                .addMapping(Libro::getAutor, LibroDTO::setNombreCompletoAutor)
                //.addMapping(Libro::getFotoUrl, LibroDTO::setFoto) // Si lo reconoce, no es necesario
                ;

        return modelMapper;
    }
}
