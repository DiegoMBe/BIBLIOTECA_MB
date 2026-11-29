package com.diegomb.controller;

import com.diegomb.model.Categoria;
import com.diegomb.service.CategoriaServiceImpl;
import com.diegomb.service.ICategoriaService;
import lombok.AllArgsConstructor;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController // Para que asuma implicitamente @Controller + @ResponseBody y develva un JSON
@RequestMapping("/v1/categorias")
//@AllArgsConstructor
@RequiredArgsConstructor
public class CategoriaController {

    //@Autowired
    private final ICategoriaService service; // Por: CategoriaServiceImpl

    /*public CategoriaController(ICategoriaService service) {
        this.service = service;
    }*/

    @GetMapping
    public Categoria getCategoria(){
        //service = new CategoriaService();
        return service.validAndGetCategoria(1);
    }
}
