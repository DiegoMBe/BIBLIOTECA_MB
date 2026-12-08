package com.diegomb.service;

import com.diegomb.model.Libro;
import org.springframework.web.multipart.MultipartFile;

public interface ILibroService extends ICRUD<Libro, Integer> {

    // Si llega un archivo, se sube a Supabase Storage y su URL pública reemplaza a fotoUrl; si no, igual que save/update
    Libro saveWithPhoto(Libro libro, MultipartFile file) throws Exception;

    Libro updateWithPhoto(Integer id, Libro libro, MultipartFile file) throws Exception;
}
